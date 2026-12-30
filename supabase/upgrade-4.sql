-- Profile dashboard upgrade. Run once in the SQL Editor (after upgrade-3.sql).
-- Adds: profile photo, notification settings, vendor business details and media,
-- vendor reviews, recently viewed, enquiries, bookings, profile views, plans and payments.

-- ---------- Profiles ----------
alter table public.profiles add column if not exists avatar_url text not null default '';
alter table public.profiles add column if not exists notif_prefs jsonb not null default '{"replies":true,"new_vendors":true,"reminders":true}'::jsonb;

-- ---------- Vendors ----------
alter table public.vendors add column if not exists about text not null default '';
alter table public.vendors add column if not exists services jsonb not null default '[]'::jsonb;
alter table public.vendors add column if not exists packages jsonb not null default '[]'::jsonb;
alter table public.vendors add column if not exists gallery jsonb not null default '[]'::jsonb;
alter table public.vendors add column if not exists cover_url text not null default '';
alter table public.vendors add column if not exists logo_url text not null default '';
alter table public.vendors add column if not exists phone text not null default '';
alter table public.vendors add column if not exists email text not null default '';
alter table public.vendors add column if not exists established_year integer;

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
drop trigger if exists vendors_protect_fields on public.vendors;
create trigger vendors_protect_fields before insert or update on public.vendors
for each row execute function public.protect_vendor_fields();

-- ---------- Reviews per vendor ----------
alter table public.reviews add column if not exists vendor_slug text;
alter table public.reviews add column if not exists vendor_name text not null default '';
alter table public.reviews add column if not exists author_name text not null default '';
alter table public.reviews add column if not exists rating integer check (rating is null or (rating between 1 and 5));
alter table public.reviews add column if not exists vendor_reply text not null default '';
alter table public.reviews add column if not exists updated_at timestamptz not null default now();
create index if not exists reviews_vendor_idx on public.reviews (vendor_slug);

drop policy if exists "update own review" on public.reviews;
create policy "update own review" on public.reviews for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and status = 'pending');
drop policy if exists "delete own review" on public.reviews;
create policy "delete own review" on public.reviews for delete to authenticated
  using (user_id = auth.uid());
drop policy if exists "vendor reads own reviews" on public.reviews;
create policy "vendor reads own reviews" on public.reviews for select to authenticated
  using (exists (select 1 from public.vendors v where v.slug = reviews.vendor_slug and v.owner_id = auth.uid()));
drop policy if exists "admin reads reviews" on public.reviews;
create policy "admin reads reviews" on public.reviews for select to authenticated
  using (public.is_admin());
grant update, delete on public.reviews to authenticated;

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
drop trigger if exists reviews_refresh_rating on public.reviews;
create trigger reviews_refresh_rating after insert or update or delete on public.reviews
for each row execute function public.refresh_vendor_rating();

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

-- ---------- Recently viewed vendors ----------
create table if not exists public.recently_viewed (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vendor_slug text not null,
  viewed_at timestamptz not null default now(),
  primary key (user_id, vendor_slug)
);
alter table public.recently_viewed enable row level security;
drop policy if exists "own recently viewed read" on public.recently_viewed;
drop policy if exists "own recently viewed insert" on public.recently_viewed;
drop policy if exists "own recently viewed update" on public.recently_viewed;
drop policy if exists "own recently viewed delete" on public.recently_viewed;
create policy "own recently viewed read" on public.recently_viewed for select to authenticated using (user_id = auth.uid());
create policy "own recently viewed insert" on public.recently_viewed for insert to authenticated with check (user_id = auth.uid());
create policy "own recently viewed update" on public.recently_viewed for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own recently viewed delete" on public.recently_viewed for delete to authenticated using (user_id = auth.uid());
grant select, insert, update, delete on public.recently_viewed to authenticated;

-- ---------- Enquiries (quote requests) ----------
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
alter table public.enquiries enable row level security;
drop policy if exists "send enquiry" on public.enquiries;
drop policy if exists "read own enquiries" on public.enquiries;
drop policy if exists "vendor reads enquiries" on public.enquiries;
drop policy if exists "vendor updates enquiries" on public.enquiries;
drop policy if exists "vendor deletes enquiries" on public.enquiries;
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
grant insert on public.enquiries to anon, authenticated;
grant select, update, delete on public.enquiries to authenticated;

-- ---------- Bookings ----------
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
alter table public.bookings enable row level security;
drop policy if exists "read own bookings" on public.bookings;
drop policy if exists "vendor manages bookings" on public.bookings;
drop policy if exists "admin manages bookings" on public.bookings;
create policy "read own bookings" on public.bookings for select to authenticated using (user_id = auth.uid());
create policy "vendor manages bookings" on public.bookings for all to authenticated
  using (exists (select 1 from public.vendors v where v.slug = bookings.vendor_slug and v.owner_id = auth.uid()))
  with check (exists (select 1 from public.vendors v where v.slug = bookings.vendor_slug and v.owner_id = auth.uid()));
create policy "admin manages bookings" on public.bookings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.bookings to authenticated;

-- ---------- Vendor profile views ----------
create table if not exists public.vendor_views (
  id bigint generated always as identity primary key,
  vendor_slug text not null,
  created_at timestamptz not null default now()
);
create index if not exists vendor_views_slug_idx on public.vendor_views (vendor_slug, created_at);
alter table public.vendor_views enable row level security;
drop policy if exists "track vendor view" on public.vendor_views;
drop policy if exists "read own vendor views" on public.vendor_views;
create policy "track vendor view" on public.vendor_views for insert to anon, authenticated with check (true);
create policy "read own vendor views" on public.vendor_views for select to authenticated
  using (public.is_admin() or exists (select 1 from public.vendors v where v.slug = vendor_views.vendor_slug and v.owner_id = auth.uid()));
grant insert on public.vendor_views to anon, authenticated;
grant select on public.vendor_views to authenticated;

-- ---------- Plans, subscriptions and payments ----------
create table if not exists public.plans (
  code text primary key,
  name text not null,
  price integer not null default 0,
  period text not null default 'month',
  features jsonb not null default '[]'::jsonb,
  sort integer not null default 0
);
insert into public.plans (code, name, price, period, features, sort) values
  ('free', 'Starter', 0, 'month', '["Basic profile page", "Up to 6 portfolio photos", "Enquiry form"]'::jsonb, 0),
  ('silver', 'Silver', 999, 'month', '["Up to 20 portfolio photos", "Profile views analytics", "Email support"]'::jsonb, 1),
  ('gold', 'Gold', 1999, 'month', '["Up to 50 portfolio photos", "Featured listing", "Priority support"]'::jsonb, 2),
  ('platinum', 'Platinum', 3499, 'month', '["Unlimited portfolio photos", "Top featured listing", "Dedicated manager"]'::jsonb, 3)
on conflict (code) do nothing;
alter table public.plans enable row level security;
drop policy if exists "read plans" on public.plans;
create policy "read plans" on public.plans for select to anon, authenticated using (true);
grant select on public.plans to anon, authenticated;

create table if not exists public.vendor_subscriptions (
  vendor_slug text primary key,
  plan text not null default 'free',
  status text not null default 'active' check (status in ('pending', 'active', 'cancelled')),
  started_at timestamptz not null default now(),
  renews_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.vendor_subscriptions enable row level security;
drop policy if exists "read own subscription" on public.vendor_subscriptions;
drop policy if exists "create own subscription" on public.vendor_subscriptions;
drop policy if exists "update own subscription" on public.vendor_subscriptions;
drop policy if exists "admin manages subscriptions" on public.vendor_subscriptions;
create policy "read own subscription" on public.vendor_subscriptions for select to authenticated
  using (public.is_admin() or exists (select 1 from public.vendors v where v.slug = vendor_subscriptions.vendor_slug and v.owner_id = auth.uid()));
create policy "create own subscription" on public.vendor_subscriptions for insert to authenticated
  with check (exists (select 1 from public.vendors v where v.slug = vendor_subscriptions.vendor_slug and v.owner_id = auth.uid()));
create policy "update own subscription" on public.vendor_subscriptions for update to authenticated
  using (exists (select 1 from public.vendors v where v.slug = vendor_subscriptions.vendor_slug and v.owner_id = auth.uid()))
  with check (exists (select 1 from public.vendors v where v.slug = vendor_subscriptions.vendor_slug and v.owner_id = auth.uid()));
create policy "admin manages subscriptions" on public.vendor_subscriptions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert, update on public.vendor_subscriptions to authenticated;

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
drop trigger if exists subscriptions_protect on public.vendor_subscriptions;
create trigger subscriptions_protect before insert or update on public.vendor_subscriptions
for each row execute function public.protect_subscription();

create table if not exists public.vendor_payments (
  id uuid primary key default gen_random_uuid(),
  vendor_slug text not null,
  plan text not null,
  amount integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
alter table public.vendor_payments enable row level security;
drop policy if exists "read own payments" on public.vendor_payments;
drop policy if exists "request payment" on public.vendor_payments;
drop policy if exists "admin manages payments" on public.vendor_payments;
create policy "read own payments" on public.vendor_payments for select to authenticated
  using (public.is_admin() or exists (select 1 from public.vendors v where v.slug = vendor_payments.vendor_slug and v.owner_id = auth.uid()));
create policy "request payment" on public.vendor_payments for insert to authenticated
  with check (status = 'pending' and exists (select 1 from public.vendors v where v.slug = vendor_payments.vendor_slug and v.owner_id = auth.uid()));
create policy "admin manages payments" on public.vendor_payments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select, insert on public.vendor_payments to authenticated;

-- ---------- Storage: users upload only into their own folder ----------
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

-- ---------- Delete my account ----------
create or replace function public.delete_my_account() returns boolean
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then return false; end if;
  delete from auth.users where id = auth.uid();
  return true;
end; $$;
grant execute on function public.delete_my_account() to authenticated;
