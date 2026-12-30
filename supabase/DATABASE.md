# WeddingDost database guide

## Run the full upgrade

1. Open your Supabase project.
2. Go to **SQL Editor** and click **New query**.
3. Copy all of `supabase/upgrade-all.sql` and paste it in.
4. Click **Run** once.

`upgrade-all.sql` is one complete file for everything: base tables, profiles, vendor accounts, reviews, messages, recently viewed, enquiries, bookings, vendor views, plans, subscriptions, payments and photo storage rules. It is safe to run on a new database. It is also safe to run on an old database that missed `upgrade-2.sql`, `upgrade-3.sql` or `upgrade-4.sql`. It keeps your existing data.

You do not need to run the older files (`schema.sql`, `upgrade-2.sql`, `upgrade-3.sql`, `upgrade-4.sql`) if you run `upgrade-all.sql`.

## After the upgrade

1. Go to **Authentication > URL Configuration**. Add your site URL and your login page URL (for example `https://weddingdost.com/login/`).
2. Log in on the site once, so your profile row is created.
3. Make your account the admin. In the SQL Editor, replace the email and run:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

4. Add real vendors and venues from the admin panel. The site has no sample data.

## Tables

| Table | What it stores |
| --- | --- |
| `vendors` | Vendor profiles, services, packages, gallery, plan status fields |
| `venues` | Venue data |
| `profiles` | User profile, role (`guest`, `vendor`, `admin`), photo, notification settings |
| `conversations` | One message thread per guest and vendor |
| `messages` | Messages in each thread |
| `reviews` | Vendor reviews, rating and vendor reply |
| `recently_viewed` | Vendors a user looked at recently |
| `enquiries` | Quote requests sent to vendors |
| `bookings` | Vendor bookings |
| `vendor_views` | Profile view count for vendors |
| `plans` | Starter, Silver, Gold and Platinum plans |
| `vendor_subscriptions` | Vendor plan status (`pending`, `active`, `cancelled`) |
| `vendor_payments` | Plan payment requests and paid records |
| `app_link_requests` | Phone numbers that asked for an app link |

## Storage

Bucket name: `wd-media` (public read). Logged-in users can upload only into `avatars/<user-id>/` and `vendors/<user-id>/`. Max file size is 5 MB. File types: JPG, PNG, WebP.

## Payment flow

There is no payment gateway. A vendor chooses a paid plan and sends a request. The row in `vendor_subscriptions` is `pending`, and a row in `vendor_payments` is `pending`. The admin opens **Admin > Plans** and activates it. Then the subscription becomes `active` and the payment becomes `paid`.
