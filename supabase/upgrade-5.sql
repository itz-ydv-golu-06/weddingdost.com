-- Developer role, role management and admin creation. Run once after upgrade-4.sql.
-- The developer role can access everything, create roles and make any user an admin.
-- If you have not run upgrade-2, upgrade-3 or upgrade-4, run upgrade-all.sql instead.

create table if not exists public.roles (
  code text primary key,
  name text not null,
  description text not null default '',
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

insert into public.roles (code, name, description, is_system) values
  ('developer', 'Developer', 'Full access to everything, roles and admins.', true),
  ('admin', 'Admin', 'Manages businesses, properties, messages, guests and plans.', true),
  ('vendor', 'Vendor', 'Business dashboard for one vendor.', true),
  ('guest', 'Guest', 'Wedding planner profile.', true)
on conflict (code) do nothing;

-- Profiles can now use any role code from the roles table.
alter table public.profiles drop constraint if exists profiles_role_check;

-- True when the signed-in user has the developer role.
create or replace function public.is_developer()
returns boolean
language sql
security definer
set search_path = public
stable
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'developer'); $$;

grant execute on function public.is_developer() to authenticated, anon;

-- Admins and developers both have full admin access.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'developer')); $$;

-- Only a developer can change a profile role. New users can only be guest or vendor.
create or replace function public.protect_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null and not public.is_developer() and new.role not in ('guest', 'vendor') then
      raise exception 'New accounts can only be guest or vendor.';
    end if;
  elsif new.role is distinct from old.role then
    if auth.uid() is not null and not public.is_developer() then
      raise exception 'Only a developer can change a role.';
    end if;
  end if;
  return new;
end; $$;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role before insert or update on public.profiles
for each row execute function public.protect_profile_role();

-- System roles keep their code and cannot be deleted.
create or replace function public.protect_roles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    if old.is_system then raise exception 'System roles cannot be deleted.'; end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and old.is_system and new.code is distinct from old.code then
    raise exception 'System role codes cannot be changed.';
  end if;
  return new;
end; $$;

drop trigger if exists roles_protect on public.roles;
create trigger roles_protect before update or delete on public.roles
for each row execute function public.protect_roles();

-- Roles: signed-in users can read the list. Only a developer can add, change or delete roles.
alter table public.roles enable row level security;
drop policy if exists "read roles" on public.roles;
create policy "read roles" on public.roles for select to authenticated using (true);
drop policy if exists "developer manages roles" on public.roles;
create policy "developer manages roles" on public.roles for all to authenticated
  using (public.is_developer()) with check (public.is_developer());
grant select on public.roles to authenticated;
grant insert, update, delete on public.roles to authenticated;

-- A developer can delete another user account. The profile, messages and reviews are removed by cascade.
create or replace function public.developer_delete_user(p_id uuid) returns boolean
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_developer() then return false; end if;
  if p_id = auth.uid() then return false; end if;
  delete from auth.users where id = p_id;
  return true;
end; $$;
grant execute on function public.developer_delete_user(uuid) to authenticated;
