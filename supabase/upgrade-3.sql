-- Vendor accounts: vendor role, business details and pending vendor rows. Run once in the SQL Editor (after upgrade-2.sql).

-- Profiles can now be guest, vendor or admin.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('guest', 'vendor', 'admin'));
alter table public.profiles add column if not exists business_name text not null default '';
alter table public.profiles add column if not exists category text not null default '';

-- A vendor row can belong to one login account.
alter table public.vendors add column if not exists owner_id uuid references auth.users(id) on delete set null;
alter table public.vendors add column if not exists created_at timestamptz not null default now();
create index if not exists vendors_owner_idx on public.vendors (owner_id);

-- Guests and vendors can create their own profile row. Role is fixed to guest or vendor (never admin).
drop policy if exists "create own profile" on public.profiles;
create policy "create own profile" on public.profiles for insert to authenticated
  with check (id = auth.uid() and role in ('guest', 'vendor'));

-- Vendors can see and change only their own vendor row. New rows stay hidden until the admin shows them.
drop policy if exists "vendor reads own vendor" on public.vendors;
create policy "vendor reads own vendor" on public.vendors for select to authenticated
  using (owner_id = auth.uid());
drop policy if exists "vendor creates own vendor" on public.vendors;
create policy "vendor creates own vendor" on public.vendors for insert to authenticated
  with check (owner_id = auth.uid() and is_active = false);
drop policy if exists "vendor updates own vendor" on public.vendors;
create policy "vendor updates own vendor" on public.vendors for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

grant insert on public.vendors to authenticated;
