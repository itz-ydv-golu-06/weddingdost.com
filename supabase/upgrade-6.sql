-- Separate developer login table. Run once after upgrade-5.sql (or run upgrade-all.sql).
-- Add a row in Supabase Table Editor > developers with a username and a password.
-- A trigger hashes the password and creates a real Supabase login account with the developer role.
-- The developer page logs in with this username and password.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.developers (
  username text primary key check (username ~ '^[A-Za-z0-9_.-]{3,30}$'),
  password text not null,
  created_at timestamptz not null default now()
);

-- No public access. Only the Supabase dashboard (Table Editor / SQL Editor) can read or edit this table.
alter table public.developers enable row level security;
revoke all on public.developers from anon, authenticated;

-- Lowercase the username, hash the password and block username changes.
create or replace function public.developers_before_save() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
begin
  new.username := lower(trim(new.username));
  if tg_op = 'UPDATE' and new.username is distinct from old.username then
    raise exception 'Developer username cannot be changed. Delete the row and add a new one.';
  end if;
  if new.password is null or length(new.password) < 6 then
    raise exception 'Developer password must be at least 6 characters.';
  end if;
  if new.password !~ '^\$2[aby]\$' then
    new.password := extensions.crypt(new.password, extensions.gen_salt('bf'));
  end if;
  return new;
end; $$;

drop trigger if exists developers_before_save on public.developers;
create trigger developers_before_save before insert or update on public.developers
for each row execute function public.developers_before_save();

-- Create or update the matching login account in Supabase Auth and the developer profile.
create or replace function public.developers_after_save() returns trigger
language plpgsql security definer set search_path = public, auth, extensions as $$
declare
  dev_email text := new.username || '@developer.weddingdost.local';
  uid uuid;
begin
  select id into uid from auth.users where email = dev_email;
  if uid is null then
    uid := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) values (
      '00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
      dev_email, new.password, now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(),
      '', '', '', ''
    );
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      uid::text, uid,
      jsonb_build_object('sub', uid::text, 'email', dev_email, 'email_verified', true, 'phone_verified', false),
      'email', now(), now(), now()
    )
    on conflict do nothing;
  else
    update auth.users
      set encrypted_password = new.password, updated_at = now(),
          email_confirmed_at = coalesce(email_confirmed_at, now())
      where id = uid;
  end if;

  insert into public.profiles (id, email, full_name, role)
  values (uid, dev_email, new.username, 'developer')
  on conflict (id) do update
    set email = excluded.email, full_name = excluded.full_name, role = 'developer', updated_at = now();

  return new;
end; $$;

drop trigger if exists developers_after_save on public.developers;
create trigger developers_after_save after insert or update of username, password on public.developers
for each row execute function public.developers_after_save();

-- Check a username and password. Returns the login email only when both match.
create or replace function public.developer_login(p_username text, p_password text) returns text
language sql security definer set search_path = public, extensions stable as $$
  select lower(username) || '@developer.weddingdost.local'
  from public.developers
  where username = lower(trim(coalesce(p_username, '')))
    and password = extensions.crypt(coalesce(p_password, ''), password)
  limit 1;
$$;
grant execute on function public.developer_login(text, text) to anon, authenticated;
