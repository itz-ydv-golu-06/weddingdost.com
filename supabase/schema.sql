-- WeddingDost tables, security rules and storage bucket. Run once in the SQL Editor, then run seed.sql.

create table public.vendors (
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
  img text,                          -- optional: 'storage:vendors/photo.jpg'
  sort integer not null default 0,
  is_active boolean not null default true
);

create table public.venues (
  slug text primary key,
  data jsonb not null,               -- full venue object used by the venue pages
  sort integer not null default 0,
  is_active boolean not null default true
);

create table public.reviews (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 20 and 2000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table public.app_link_requests (
  id bigint generated always as identity primary key,
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  sent_at timestamptz not null default now()
);

-- Row Level Security: the public key can only do what is listed here.
alter table public.vendors enable row level security;
alter table public.venues enable row level security;
alter table public.reviews enable row level security;
alter table public.app_link_requests enable row level security;

create policy "read active vendors" on public.vendors for select using (is_active);
create policy "read active venues" on public.venues for select using (is_active);
create policy "post own pending review" on public.reviews for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending');
create policy "read approved or own reviews" on public.reviews for select
  using (status = 'approved' or user_id = auth.uid());
create policy "request app link" on public.app_link_requests for insert to anon, authenticated with check (true);

grant select on public.vendors, public.venues, public.reviews to anon, authenticated;
grant insert on public.reviews to authenticated;
grant insert on public.app_link_requests to anon, authenticated;

-- Public photo bucket. Visitors can view; only you (dashboard) can upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wd-media', 'wd-media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
-- Guest profiles, guest-to-business messages and the admin role. Run once in the SQL Editor (after schema.sql).

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  partner_name text not null default '',
  phone text not null default '',
  city text not null default '',
  wedding_date date,
  role text not null default 'guest' check (role in ('guest','admin')),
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

-- True when the signed-in user has the admin role.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'); $$;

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

alter table public.profiles enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.vendors enable row level security;
alter table public.venues enable row level security;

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

-- Profiles: a guest reads and edits only their own row. Admin reads all.
create policy "read own profile" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "create own profile" on public.profiles for insert to authenticated
  with check (id = auth.uid() and role = 'guest');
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

-- Admin can see and manage every vendor (business) and venue (property).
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

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.conversations to authenticated;
grant select, insert on public.messages to authenticated;
grant update, delete on public.vendors, public.venues to authenticated;

-- Make your own account the admin:
-- 1. Log in on the site once, so your profile row exists.
-- 2. Replace the email below and run this line in the SQL Editor.
-- update public.profiles set role = 'admin' where email = 'you@example.com';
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
