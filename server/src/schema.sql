-- WeddingDost database schema (SQLite). Times are unix milliseconds.

create table if not exists vendors (
  id integer primary key autoincrement,
  slug text unique not null,
  name text not null,
  category text not null check (category in ('Venues','Photographers','Makeup','Decorators','Invitations','Mehndi')),
  city text not null,
  price integer not null,
  unit text not null,
  rating_avg real not null default 0,
  review_count integer not null default 0,
  is_active integer not null default 1,
  created_at integer not null default (strftime('%s','now') * 1000)
);
create index if not exists vendors_filter_idx on vendors (category, city);

create table if not exists users (
  id integer primary key autoincrement,
  phone text unique not null,
  name text,
  created_at integer not null default (strftime('%s','now') * 1000)
);

create table if not exists otp_codes (
  id integer primary key autoincrement,
  phone text not null,
  code_hash text not null,
  expires_at integer not null,
  attempts integer not null default 0,
  consumed_at integer
);
create index if not exists otp_codes_phone_idx on otp_codes (phone, id);

create table if not exists sessions (
  id integer primary key autoincrement,
  user_id integer not null references users(id) on delete cascade,
  token_hash text unique not null,
  expires_at integer not null,
  created_at integer not null default (strftime('%s','now') * 1000)
);

create table if not exists reviews (
  id integer primary key autoincrement,
  user_id integer not null references users(id),
  body text not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at integer not null default (strftime('%s','now') * 1000)
);
create index if not exists reviews_user_idx on reviews (user_id, created_at);

create table if not exists app_link_requests (
  id integer primary key autoincrement,
  phone text not null,
  sent_at integer not null default (strftime('%s','now') * 1000)
);

create table if not exists chat_threads (
  id text primary key,
  user_id integer references users(id),
  guest_token_hash text,
  created_at integer not null default (strftime('%s','now') * 1000)
);

create table if not exists chat_messages (
  id integer primary key autoincrement,
  thread_id text not null references chat_threads(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  created_at integer not null default (strftime('%s','now') * 1000)
);
create index if not exists chat_messages_thread_idx on chat_messages (thread_id, id);
