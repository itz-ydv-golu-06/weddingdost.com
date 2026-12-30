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
