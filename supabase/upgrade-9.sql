-- WeddingDost upgrade 9. Run this whole file ONCE in the Supabase SQL Editor.
-- Adds:
--   1. property_options on vendors (fixed option lists picked by businesses)
--   2. role_permissions table and my_permissions() for the permission editor
--   3. Admin and developer edit rights on reviews and plans

-- ---------- 1. Property options (fixed list, not custom) ----------
alter table public.vendors add column if not exists property_options jsonb not null default '[]'::jsonb;

-- ---------- 2. Role permissions ----------
create table if not exists public.role_permissions (
  role_code text not null references public.roles(code) on delete cascade,
  permission text not null,
  created_at timestamptz not null default now(),
  primary key (role_code, permission)
);
alter table public.role_permissions enable row level security;

drop policy if exists "read role permissions" on public.role_permissions;
drop policy if exists "developer manages role permissions" on public.role_permissions;

create policy "read role permissions" on public.role_permissions for select to authenticated using (true);
create policy "developer manages role permissions" on public.role_permissions for all to authenticated
  using (public.is_developer()) with check (public.is_developer());

grant select, insert, update, delete on public.role_permissions to authenticated;

-- Permissions of the signed-in user. Developer gets '*'.
create or replace function public.my_permissions()
returns text[]
language sql
security definer
set search_path = public
stable
as $$
  select case
    when exists (select 1 from public.profiles where id = auth.uid() and role = 'developer')
      then array['*']::text[]
    else coalesce((
      select array_agg(rp.permission)
      from public.role_permissions rp
      where rp.role_code = (select role from public.profiles where id = auth.uid())
    ), array[]::text[])
  end;
$$;
grant execute on function public.my_permissions() to authenticated;

-- Default permissions for the admin role.
insert into public.role_permissions (role_code, permission) values
  ('admin', 'analytics'),
  ('admin', 'vendors_view'), ('admin', 'vendors_edit'), ('admin', 'vendors_delete'),
  ('admin', 'venues_view'), ('admin', 'venues_edit'), ('admin', 'venues_delete'),
  ('admin', 'messages_view'), ('admin', 'messages_reply'),
  ('admin', 'guests_view'),
  ('admin', 'plans_view'), ('admin', 'plans_manage'),
  ('admin', 'reviews_view'), ('admin', 'reviews_edit')
on conflict do nothing;

-- ---------- 3. Admin and developer can manage reviews and plans ----------
drop policy if exists "admin manages reviews" on public.reviews;
create policy "admin manages reviews" on public.reviews for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin manages plans" on public.plans;
create policy "admin manages plans" on public.plans for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.plans to authenticated;
