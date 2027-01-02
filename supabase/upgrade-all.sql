-- WeddingDost full database upgrade. Run this whole file ONCE in the Supabase SQL Editor.
-- It is safe on a new database and on an old database that missed any older upgrade file (upgrade-2 to upgrade-5).
-- It creates all tables, security rules, functions, triggers, plans and storage rules.
-- It does not delete any existing data.

-- ==================== 1. TABLES ====================

create table if not exists public.vendors (
  slug text primary key,
  name text not null,
  category text not null,
  city text not null,
  loc text not null,
  price integer not null,
  unit text not null default '',
  rating numeric(2,1) not null default 0,
  reviews integer not null default 0,
  verified boolean not null default false,
  img text,
  sort integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.venues (
  slug text primary key,
  data jsonb not null,
  sort integer not null default 0,
  is_active boolean not null default true
);

create table if not exists public.reviews (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 20 and 2000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.app_link_requests (
  id bigint generated always as identity primary key,
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  sent_at timestamptz not null default now()
);

create table if not exists public.roles (
  code text primary key,
  name text not null,
  description text not null default '',
  is_system boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  partner_name text not null default '',
  phone text not null default '',
  city text not null default '',
  wedding_date date,
  role text not null default 'guest',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vendor_slug text not null,
  vendor_name text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, vendor_slug)
);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender text not null check (sender in ('guest','business')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists messages_conversation_idx on public.messages (conversation_id, id);

create table if not exists public.recently_viewed (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vendor_slug text not null,
  viewed_at timestamptz not null default now(),
  primary key (user_id, vendor_slug)
);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  vendor_slug text not null,
  user_id uuid default auth.uid() references auth.users(id) on delete set null,
  name text not null,
  phone text not null,
  wedding_date date,
  guests integer,
  message text not null default '',
  status text not null default 'new' check (status in ('new', 'replied', 'closed')),
  created_at timestamptz not null default now()
);
create index if not exists enquiries_vendor_idx on public.enquiries (vendor_slug, created_at desc);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  vendor_slug text not null,
  user_id uuid default auth.uid() references auth.users(id) on delete set null,
  customer_name text not null,
  phone text not null,
  event_type text not null default 'Wedding',
  event_date date not null,
  guests integer not null default 0,
  amount integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  notes text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists bookings_vendor_idx on public.bookings (vendor_slug, event_date);

create table if not exists public.vendor_views (
  id bigint generated always as identity primary key,
  vendor_slug text not null,
  created_at timestamptz not null default now()
);
create index if not exists vendor_views_slug_idx on public.vendor_views (vendor_slug, created_at);

create table if not exists public.plans (
  code text primary key,
  name text not null,
  price integer not null default 0,
  period text not null default 'month',
  features jsonb not null default '[]'::jsonb,
  sort integer not null default 0
);

create table if not exists public.vendor_subscriptions (
  vendor_slug text primary key,
  plan text not null default 'free',
  status text not null default 'active' check (status in ('pending', 'active', 'cancelled')),
  started_at timestamptz not null default now(),
  renews_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.vendor_payments (
  id uuid primary key default gen_random_uuid(),
  vendor_slug text not null,
  plan text not null,
  amount integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

-- ==================== 2. COLUMNS FOR EXISTING TABLES ====================

-- Profiles: role and business fields. Any role code from public.roles is allowed.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add column if not exists business_name text not null default '';
alter table public.profiles add column if not exists category text not null default '';
alter table public.profiles add column if not exists avatar_url text not null default '';
alter table public.profiles add column if not exists notif_prefs jsonb not null default '{"replies":true,"new_vendors":true,"reminders":true}'::jsonb;

-- Vendors: owner and business details.
alter table public.vendors add column if not exists owner_id uuid references auth.users(id) on delete set null;
alter table public.vendors add column if not exists created_at timestamptz not null default now();
create index if not exists vendors_owner_idx on public.vendors (owner_id);
alter table public.vendors add column if not exists about text not null default '';
alter table public.vendors add column if not exists services jsonb not null default '[]'::jsonb;
alter table public.vendors add column if not exists packages jsonb not null default '[]'::jsonb;
alter table public.vendors add column if not exists gallery jsonb not null default '[]'::jsonb;
alter table public.vendors add column if not exists cover_url text not null default '';
alter table public.vendors add column if not exists logo_url text not null default '';
alter table public.vendors add column if not exists phone text not null default '';
alter table public.vendors add column if not exists email text not null default '';
alter table public.vendors add column if not exists established_year integer;

-- Reviews per vendor.
alter table public.reviews add column if not exists vendor_slug text;
alter table public.reviews add column if not exists vendor_name text not null default '';
alter table public.reviews add column if not exists author_name text not null default '';
alter table public.reviews add column if not exists rating integer check (rating is null or (rating between 1 and 5));
alter table public.reviews add column if not exists vendor_reply text not null default '';
alter table public.reviews add column if not exists updated_at timestamptz not null default now();
create index if not exists reviews_vendor_idx on public.reviews (vendor_slug);

-- ==================== 3. FUNCTIONS ====================

-- True when the signed-in user has the admin or developer role.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'developer')); $$;

-- True when the signed-in user has the developer role.
create or replace function public.is_developer()
returns boolean
language sql
security definer
set search_path = public
stable
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'developer'); $$;
grant execute on function public.is_developer() to authenticated, anon;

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

-- Role of the signed-in user. Stops a guest from making themself an admin.
create or replace function public.my_role()
returns text
language sql
security definer
set search_path = public
stable
as $$ select coalesce((select role from public.profiles where id = auth.uid()), 'guest'); $$;

grant execute on function public.is_admin() to authenticated, anon;
grant execute on function public.my_role() to authenticated, anon;

-- Only the admin can change approval, verification and rating fields.
create or replace function public.protect_vendor_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('wd.internal', true), '') = '1' then return new; end if;
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      if new.verified is true or coalesce(new.rating, 0) <> 0 or coalesce(new.reviews, 0) <> 0 then
        raise exception 'Only an admin can change verification and rating.';
      end if;
    elsif new.is_active is distinct from old.is_active
       or new.verified is distinct from old.verified
       or new.rating is distinct from old.rating
       or new.reviews is distinct from old.reviews
       or new.owner_id is distinct from old.owner_id
       or new.slug is distinct from old.slug then
      raise exception 'Only an admin can change this field.';
    end if;
  end if;
  return new;
end; $$;

-- Keep the vendor rating and review count in sync with approved reviews.
create or replace function public.refresh_vendor_rating() returns trigger
language plpgsql security definer set search_path = public as $$
declare target text;
begin
  perform set_config('wd.internal', '1', true);
  if tg_op = 'DELETE' then target := old.vendor_slug;
  else target := new.vendor_slug; if target is null then target := old.vendor_slug; end if; end if;
  if target is not null then
    update public.vendors v set
      reviews = (select count(*) from public.reviews r where r.vendor_slug = target and r.status = 'approved'),
      rating = coalesce((select round(avg(r.rating)::numeric, 1) from public.reviews r where r.vendor_slug = target and r.status = 'approved' and r.rating is not null), 0)
    where v.slug = target;
  end if;
  perform set_config('wd.internal', '', true);
  return null;
end; $$;

-- A vendor writes a reply on a review of their own business.
create or replace function public.vendor_reply_review(p_review_id bigint, p_reply text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not exists (
    select 1 from public.reviews r join public.vendors v on v.slug = r.vendor_slug
    where r.id = p_review_id and v.owner_id = auth.uid()
  ) then return false; end if;
  update public.reviews set vendor_reply = coalesce(p_reply, ''), updated_at = now() where id = p_review_id;
  return true;
end; $$;
grant execute on function public.vendor_reply_review(bigint, text) to authenticated;

-- A vendor can only ask for a paid plan. Only the admin can activate it.
create or replace function public.protect_subscription() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.plan = 'free' then
      if new.status <> 'active' then raise exception 'Free plan is active by default.'; end if;
    elsif new.status <> 'pending' then
      raise exception 'Only an admin can activate a paid plan.';
    end if;
  end if;
  return new;
end; $$;

-- Delete the signed-in user's account. Profiles, messages and reviews are removed by cascade.
create or replace function public.delete_my_account() returns boolean
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then return false; end if;
  delete from auth.users where id = auth.uid();
  return true;
end; $$;
grant execute on function public.delete_my_account() to authenticated;

-- ==================== 4. TRIGGERS ====================

drop trigger if exists vendors_protect_fields on public.vendors;
create trigger vendors_protect_fields before insert or update on public.vendors
for each row execute function public.protect_vendor_fields();

drop trigger if exists reviews_refresh_rating on public.reviews;
create trigger reviews_refresh_rating after insert or update or delete on public.reviews
for each row execute function public.refresh_vendor_rating();

drop trigger if exists subscriptions_protect on public.vendor_subscriptions;
create trigger subscriptions_protect before insert or update on public.vendor_subscriptions
for each row execute function public.protect_subscription();

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role before insert or update on public.profiles
for each row execute function public.protect_profile_role();

drop trigger if exists roles_protect on public.roles;
create trigger roles_protect before update or delete on public.roles
for each row execute function public.protect_roles();

-- ==================== 5. ROW LEVEL SECURITY POLICIES ====================

alter table public.vendors enable row level security;
alter table public.venues enable row level security;
alter table public.reviews enable row level security;
alter table public.app_link_requests enable row level security;
alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.recently_viewed enable row level security;
alter table public.enquiries enable row level security;
alter table public.bookings enable row level security;
alter table public.vendor_views enable row level security;
alter table public.plans enable row level security;
alter table public.vendor_subscriptions enable row level security;
alter table public.vendor_payments enable row level security;
alter table public.roles enable row level security;

-- Drop old policies so this file can run again.
drop policy if exists "read active vendors" on public.vendors;
drop policy if exists "read active venues" on public.venues;
drop policy if exists "post own pending review" on public.reviews;
drop policy if exists "read approved or own reviews" on public.reviews;
drop policy if exists "request app link" on public.app_link_requests;
drop policy if exists "read own profile" on public.profiles;
drop policy if exists "create own profile" on public.profiles;
drop policy if exists "update own profile" on public.profiles;
drop policy if exists "read own conversations" on public.conversations;
drop policy if exists "create own conversation" on public.conversations;
drop policy if exists "update own conversation" on public.conversations;
drop policy if exists "read own messages" on public.messages;
drop policy if exists "guest sends message" on public.messages;
drop policy if exists "admin sends business message" on public.messages;
drop policy if exists "admin reads all vendors" on public.vendors;
drop policy if exists "admin changes vendors" on public.vendors;
drop policy if exists "admin deletes vendors" on public.vendors;
drop policy if exists "admin reads all venues" on public.venues;
drop policy if exists "admin changes venues" on public.venues;
drop policy if exists "admin deletes venues" on public.venues;
drop policy if exists "vendor reads own vendor" on public.vendors;
drop policy if exists "vendor creates own vendor" on public.vendors;
drop policy if exists "vendor updates own vendor" on public.vendors;
drop policy if exists "update own review" on public.reviews;
drop policy if exists "delete own review" on public.reviews;
drop policy if exists "vendor reads own reviews" on public.reviews;
drop policy if exists "admin reads reviews" on public.reviews;
drop policy if exists "own recently viewed read" on public.recently_viewed;
drop policy if exists "own recently viewed insert" on public.recently_viewed;
drop policy if exists "own recently viewed update" on public.recently_viewed;
drop policy if exists "own recently viewed delete" on public.recently_viewed;
drop policy if exists "send enquiry" on public.enquiries;
drop policy if exists "read own enquiries" on public.enquiries;
drop policy if exists "vendor reads enquiries" on public.enquiries;
drop policy if exists "vendor updates enquiries" on public.enquiries;
drop policy if exists "vendor deletes enquiries" on public.enquiries;
drop policy if exists "read own bookings" on public.bookings;
drop policy if exists "vendor manages bookings" on public.bookings;
drop policy if exists "admin manages bookings" on public.bookings;
drop policy if exists "track vendor view" on public.vendor_views;
drop policy if exists "read own vendor views" on public.vendor_views;
drop policy if exists "read plans" on public.plans;
drop policy if exists "read own subscription" on public.vendor_subscriptions;
drop policy if exists "create own subscription" on public.vendor_subscriptions;
drop policy if exists "update own subscription" on public.vendor_subscriptions;
drop policy if exists "admin manages subscriptions" on public.vendor_subscriptions;
drop policy if exists "read own payments" on public.vendor_payments;
drop policy if exists "request payment" on public.vendor_payments;
drop policy if exists "admin manages payments" on public.vendor_payments;
drop policy if exists "read roles" on public.roles;
drop policy if exists "developer manages roles" on public.roles;

-- Public vendors and venues: only active rows.
create policy "read active vendors" on public.vendors for select using (is_active);
create policy "read active venues" on public.venues for select using (is_active);
create policy "request app link" on public.app_link_requests for insert to anon, authenticated with check (true);

-- Reviews: guests write pending reviews, read approved or own reviews, edit and delete own.
create policy "post own pending review" on public.reviews for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending');
create policy "read approved or own reviews" on public.reviews for select
  using (status = 'approved' or user_id = auth.uid());
create policy "update own review" on public.reviews for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and status = 'pending');
create policy "delete own review" on public.reviews for delete to authenticated
  using (user_id = auth.uid());
create policy "vendor reads own reviews" on public.reviews for select to authenticated
  using (exists (select 1 from public.vendors v where v.slug = reviews.vendor_slug and v.owner_id = auth.uid()));
create policy "admin reads reviews" on public.reviews for select to authenticated
  using (public.is_admin());

-- Roles: signed-in users read the list. Only a developer can change roles.
create policy "read roles" on public.roles for select to authenticated using (true);
create policy "developer manages roles" on public.roles for all to authenticated
  using (public.is_developer()) with check (public.is_developer());

-- Profiles: a user reads and edits only their own row. Admin and developer read all.
create policy "read own profile" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "create own profile" on public.profiles for insert to authenticated
  with check (id = auth.uid() and role in ('guest', 'vendor'));
create policy "update own profile" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (public.is_admin() or (id = auth.uid() and role = public.my_role()));

-- Conversations: one thread per guest and vendor. Admin reads all.
create policy "read own conversations" on public.conversations for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "create own conversation" on public.conversations for insert to authenticated
  with check (user_id = auth.uid());
create policy "update own conversation" on public.conversations for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- Messages: the guest writes as "guest"; the admin replies as "business".
create policy "read own messages" on public.messages for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid())
  );
create policy "guest sends message" on public.messages for insert to authenticated
  with check (
    sender = 'guest'
    and exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid())
  );
create policy "admin sends business message" on public.messages for insert to authenticated
  with check (sender = 'business' and public.is_admin());

-- Admin can see and manage every vendor and venue.
create policy "admin reads all vendors" on public.vendors for select to authenticated
  using (public.is_admin());
create policy "admin changes vendors" on public.vendors for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes vendors" on public.vendors for delete to authenticated
  using (public.is_admin());
create policy "admin reads all venues" on public.venues for select to authenticated
  using (public.is_admin());
create policy "admin changes venues" on public.venues for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes venues" on public.venues for delete to authenticated
  using (public.is_admin());

-- Vendors can see and change only their own vendor row. New rows stay hidden until the admin shows them.
create policy "vendor reads own vendor" on public.vendors for select to authenticated
  using (owner_id = auth.uid());
create policy "vendor creates own vendor" on public.vendors for insert to authenticated
  with check (owner_id = auth.uid() and is_active = false);
create policy "vendor updates own vendor" on public.vendors for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- Recently viewed vendors: each user sees only their own list.
create policy "own recently viewed read" on public.recently_viewed for select to authenticated using (user_id = auth.uid());
create policy "own recently viewed insert" on public.recently_viewed for insert to authenticated with check (user_id = auth.uid());
create policy "own recently viewed update" on public.recently_viewed for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own recently viewed delete" on public.recently_viewed for delete to authenticated using (user_id = auth.uid());

-- Enquiries (quote requests).
create policy "send enquiry" on public.enquiries for insert to anon, authenticated
  with check (status = 'new' and (user_id is null or user_id = auth.uid()));
create policy "read own enquiries" on public.enquiries for select to authenticated using (user_id = auth.uid());
create policy "vendor reads enquiries" on public.enquiries for select to authenticated
  using (public.is_admin() or exists (select 1 from public.vendors v where v.slug = enquiries.vendor_slug and v.owner_id = auth.uid()));
create policy "vendor updates enquiries" on public.enquiries for update to authenticated
  using (public.is_admin() or exists (select 1 from public.vendors v where v.slug = enquiries.vendor_slug and v.owner_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.vendors v where v.slug = enquiries.vendor_slug and v.owner_id = auth.uid()));
create policy "vendor deletes enquiries" on public.enquiries for delete to authenticated
  using (public.is_admin() or exists (select 1 from public.vendors v where v.slug = enquiries.vendor_slug and v.owner_id = auth.uid()));

-- Bookings.
create policy "read own bookings" on public.bookings for select to authenticated using (user_id = auth.uid());
create policy "vendor manages bookings" on public.bookings for all to authenticated
  using (exists (select 1 from public.vendors v where v.slug = bookings.vendor_slug and v.owner_id = auth.uid()))
  with check (exists (select 1 from public.vendors v where v.slug = bookings.vendor_slug and v.owner_id = auth.uid()));
create policy "admin manages bookings" on public.bookings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Vendor profile views.
create policy "track vendor view" on public.vendor_views for insert to anon, authenticated with check (true);
create policy "read own vendor views" on public.vendor_views for select to authenticated
  using (public.is_admin() or exists (select 1 from public.vendors v where v.slug = vendor_views.vendor_slug and v.owner_id = auth.uid()));

-- Plans.
create policy "read plans" on public.plans for select to anon, authenticated using (true);

-- Subscriptions.
create policy "read own subscription" on public.vendor_subscriptions for select to authenticated
  using (public.is_admin() or exists (select 1 from public.vendors v where v.slug = vendor_subscriptions.vendor_slug and v.owner_id = auth.uid()));
create policy "create own subscription" on public.vendor_subscriptions for insert to authenticated
  with check (exists (select 1 from public.vendors v where v.slug = vendor_subscriptions.vendor_slug and v.owner_id = auth.uid()));
create policy "update own subscription" on public.vendor_subscriptions for update to authenticated
  using (exists (select 1 from public.vendors v where v.slug = vendor_subscriptions.vendor_slug and v.owner_id = auth.uid()))
  with check (exists (select 1 from public.vendors v where v.slug = vendor_subscriptions.vendor_slug and v.owner_id = auth.uid()));
create policy "admin manages subscriptions" on public.vendor_subscriptions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Payments.
create policy "read own payments" on public.vendor_payments for select to authenticated
  using (public.is_admin() or exists (select 1 from public.vendors v where v.slug = vendor_payments.vendor_slug and v.owner_id = auth.uid()));
create policy "request payment" on public.vendor_payments for insert to authenticated
  with check (status = 'pending' and exists (select 1 from public.vendors v where v.slug = vendor_payments.vendor_slug and v.owner_id = auth.uid()));
create policy "admin manages payments" on public.vendor_payments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ==================== 6. GRANTS ====================

grant select on public.vendors, public.venues, public.reviews to anon, authenticated;
grant insert on public.reviews to authenticated;
grant insert on public.app_link_requests to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.conversations to authenticated;
grant select, insert on public.messages to authenticated;
grant update, delete on public.vendors, public.venues to authenticated;
grant insert on public.vendors to authenticated;
grant update, delete on public.reviews to authenticated;
grant select, insert, update, delete on public.recently_viewed to authenticated;
grant insert on public.enquiries to anon, authenticated;
grant select, update, delete on public.enquiries to authenticated;
grant select, insert, update, delete on public.bookings to authenticated;
grant insert on public.vendor_views to anon, authenticated;
grant select on public.vendor_views to authenticated;
grant select on public.plans to anon, authenticated;
grant select, insert, update on public.vendor_subscriptions to authenticated;
grant select, insert on public.vendor_payments to authenticated;
grant select, insert, update, delete on public.roles to authenticated;

-- ==================== 7. PLANS ====================

insert into public.plans (code, name, price, period, features, sort) values
  ('free', 'Starter', 0, 'month', '["Basic profile page", "Up to 6 portfolio photos", "Enquiry form"]'::jsonb, 0),
  ('silver', 'Silver', 999, 'month', '["Up to 20 portfolio photos", "Profile views analytics", "Email support"]'::jsonb, 1),
  ('gold', 'Gold', 1999, 'month', '["Up to 50 portfolio photos", "Featured listing", "Priority support"]'::jsonb, 2),
  ('platinum', 'Platinum', 3499, 'month', '["Unlimited portfolio photos", "Top featured listing", "Dedicated manager"]'::jsonb, 3)
on conflict (code) do update set
  name = excluded.name, price = excluded.price, period = excluded.period,
  features = excluded.features, sort = excluded.sort;

-- ==================== 7b. SYSTEM ROLES ====================

insert into public.roles (code, name, description, is_system) values
  ('developer', 'Developer', 'Full access to everything, roles and admins.', true),
  ('admin', 'Admin', 'Manages businesses, properties, messages, guests and plans.', true),
  ('vendor', 'Vendor', 'Business dashboard for one vendor.', true),
  ('guest', 'Guest', 'Wedding planner profile.', true)
on conflict (code) do nothing;

-- ==================== 8. STORAGE ====================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wd-media', 'wd-media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "wd media public read" on storage.objects;
create policy "wd media public read" on storage.objects for select using (bucket_id = 'wd-media');
drop policy if exists "wd media own upload" on storage.objects;
create policy "wd media own upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'wd-media' and (storage.foldername(name))[1] in ('avatars', 'vendors') and (storage.foldername(name))[2] = auth.uid()::text);
drop policy if exists "wd media own change" on storage.objects;
create policy "wd media own change" on storage.objects for update to authenticated
  using (bucket_id = 'wd-media' and (storage.foldername(name))[1] in ('avatars', 'vendors') and (storage.foldername(name))[2] = auth.uid()::text);
drop policy if exists "wd media own delete" on storage.objects;
create policy "wd media own delete" on storage.objects for delete to authenticated
  using (bucket_id = 'wd-media' and (storage.foldername(name))[1] in ('avatars', 'vendors') and (storage.foldername(name))[2] = auth.uid()::text);

-- ==================== 9. DEVELOPER LOGIN TABLE ====================
-- Add a row in Table Editor > developers with a username and password.
-- The trigger hashes the password and creates a matching Supabase login with the developer role.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.developers (
  username text primary key check (username ~ '^[A-Za-z0-9_.-]{3,30}$'),
  password text not null,
  created_at timestamptz not null default now()
);

alter table public.developers enable row level security;
revoke all on public.developers from anon, authenticated;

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

create or replace function public.developer_login(p_username text, p_password text) returns text
language sql security definer set search_path = public, extensions stable as $$
  select lower(username) || '@developer.weddingdost.local'
  from public.developers
  where username = lower(trim(coalesce(p_username, '')))
    and password = extensions.crypt(coalesce(p_password, ''), password)
  limit 1;
$$;
grant execute on function public.developer_login(text, text) to anon, authenticated;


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


-- ==================== 10. UPGRADE 9: PROPERTY OPTIONS AND ROLE PERMISSIONS ====================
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
