-- WeddingDost upgrade 8. Run this whole file ONCE in the Supabase SQL Editor.
-- Adds the full booking calendar page (/calendar/):
--   1. vendor_resources: rows on the left side (hall, lawn, team)
--   2. multi-day bookings with amount, paid, email, service, location, enquiry, tentative status
--   3. a reason on blocked dates (vendor_busy_dates)

-- ---------- 1. Resources (halls, lawns, teams) ----------
create table if not exists public.vendor_resources (
  id bigint generated always as identity primary key,
  vendor_slug text not null,
  name text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists vendor_resources_slug_idx on public.vendor_resources (vendor_slug);
alter table public.vendor_resources enable row level security;

drop policy if exists "vendor reads own resources" on public.vendor_resources;
drop policy if exists "vendor manages own resources" on public.vendor_resources;
drop policy if exists "admin manages resources" on public.vendor_resources;

create policy "vendor reads own resources" on public.vendor_resources for select to authenticated
  using (exists (select 1 from public.vendors v where v.slug = vendor_resources.vendor_slug and v.owner_id = auth.uid()));
create policy "vendor manages own resources" on public.vendor_resources for all to authenticated
  using (exists (select 1 from public.vendors v where v.slug = vendor_resources.vendor_slug and v.owner_id = auth.uid()))
  with check (exists (select 1 from public.vendors v where v.slug = vendor_resources.vendor_slug and v.owner_id = auth.uid()));
create policy "admin manages resources" on public.vendor_resources for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select, insert, update, delete on public.vendor_resources to authenticated;
grant usage, select on sequence public.vendor_resources_id_seq to authenticated;

-- ---------- 2. Full calendar fields on bookings ----------
alter table public.bookings add column if not exists end_date date;
alter table public.bookings add column if not exists resource_id bigint;
alter table public.bookings add column if not exists paid integer not null default 0;
alter table public.bookings add column if not exists email text not null default '';
alter table public.bookings add column if not exists service text not null default '';
alter table public.bookings add column if not exists location text not null default '';
alter table public.bookings add column if not exists enquiry text not null default '';

-- Allow the "tentative" status too.
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check
  check (status in ('pending', 'confirmed', 'tentative', 'completed', 'cancelled'));

-- ---------- 3. Blocked dates keep a reason ----------
alter table public.vendor_busy_dates add column if not exists reason text not null default '';
