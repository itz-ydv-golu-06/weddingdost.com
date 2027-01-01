-- WeddingDost upgrade 7. Run this whole file ONCE in the Supabase SQL Editor.
-- Adds business details (capacity, rooms, facilities), busy dates for the
-- booking calendar, vendor message access, realtime messages and
-- one profile view per IP per hour.

-- ---------- 1. Business details ----------
alter table public.vendors add column if not exists capacity integer;
alter table public.vendors add column if not exists rooms integer;
alter table public.vendors add column if not exists facilities jsonb not null default '[]'::jsonb;

-- ---------- 2. Busy dates (bookings and manual blocks) ----------
create table if not exists public.vendor_busy_dates (
  vendor_slug text not null,
  busy_date date not null,
  source text not null default 'manual' check (source in ('booking', 'manual')),
  created_at timestamptz not null default now(),
  primary key (vendor_slug, busy_date)
);
alter table public.vendor_busy_dates enable row level security;

drop policy if exists "read busy dates" on public.vendor_busy_dates;
drop policy if exists "vendor adds busy dates" on public.vendor_busy_dates;
drop policy if exists "vendor removes busy dates" on public.vendor_busy_dates;
drop policy if exists "admin manages busy dates" on public.vendor_busy_dates;

create policy "read busy dates" on public.vendor_busy_dates for select to anon, authenticated using (true);
create policy "vendor adds busy dates" on public.vendor_busy_dates for insert to authenticated
  with check (exists (select 1 from public.vendors v where v.slug = vendor_slug and v.owner_id = auth.uid()));
create policy "vendor removes busy dates" on public.vendor_busy_dates for delete to authenticated
  using (exists (select 1 from public.vendors v where v.slug = vendor_slug and v.owner_id = auth.uid()));
create policy "vendor updates busy dates" on public.vendor_busy_dates for update to authenticated
  using (exists (select 1 from public.vendors v where v.slug = vendor_slug and v.owner_id = auth.uid()))
  with check (exists (select 1 from public.vendors v where v.slug = vendor_slug and v.owner_id = auth.uid()));
create policy "admin manages busy dates" on public.vendor_busy_dates for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on public.vendor_busy_dates to anon, authenticated;
grant insert, update, delete on public.vendor_busy_dates to authenticated;

-- ---------- 3. Vendor messages (read and reply) ----------
drop policy if exists "vendor reads own conversations" on public.conversations;
drop policy if exists "vendor reads own messages" on public.messages;
drop policy if exists "vendor sends business message" on public.messages;

create policy "vendor reads own conversations" on public.conversations for select to authenticated
  using (exists (select 1 from public.vendors v where v.slug = conversations.vendor_slug and v.owner_id = auth.uid()));
create policy "vendor reads own messages" on public.messages for select to authenticated
  using (exists (
    select 1 from public.conversations c join public.vendors v on v.slug = c.vendor_slug
    where c.id = messages.conversation_id and v.owner_id = auth.uid()
  ));
create policy "vendor sends business message" on public.messages for insert to authenticated
  with check (
    sender = 'business' and exists (
      select 1 from public.conversations c join public.vendors v on v.slug = c.vendor_slug
      where c.id = conversation_id and v.owner_id = auth.uid()
    )
  );

-- Live updates for messages (safe to run again).
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
exception when others then null;
end $$;

-- ---------- 4. One profile view per IP per hour ----------
alter table public.vendor_views add column if not exists ip_hash text;

create or replace function public.track_vendor_view(p_slug text) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  hdrs jsonb;
  fwd text;
  ip text;
  h text;
  recent boolean;
begin
  if p_slug is null or length(trim(p_slug)) = 0 then return false; end if;
  begin
    hdrs := coalesce(current_setting('request.headers', true), '{}')::jsonb;
  exception when others then
    hdrs := '{}'::jsonb;
  end;
  fwd := coalesce(hdrs->>'cf-connecting-ip', hdrs->>'x-real-ip', hdrs->>'x-forwarded-for', '');
  ip := trim(split_part(fwd, ',', 1));
  if ip = '' then ip := 'unknown'; end if;
  h := md5(ip);

  select exists (
    select 1 from public.vendor_views
    where vendor_slug = p_slug and ip_hash = h and created_at > now() - interval '1 hour'
  ) into recent;
  if recent then return false; end if;

  insert into public.vendor_views (vendor_slug, ip_hash) values (p_slug, h);
  return true;
end; $$;
grant execute on function public.track_vendor_view(text) to anon, authenticated;

-- The dashboard reads with the vendor account; keep the existing policies.


-- Vendors can read the name of guests who messaged them (needed for the Messages panel).
drop policy if exists "vendor reads guest profiles" on public.profiles;
create policy "vendor reads guest profiles" on public.profiles for select to authenticated
  using (exists (
    select 1 from public.conversations c join public.vendors v on v.slug = c.vendor_slug
    where c.user_id = profiles.id and v.owner_id = auth.uid()
  ));
