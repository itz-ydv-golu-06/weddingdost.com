# WeddingDost database guide

## Run the full upgrade

1. Open your Supabase project.
2. Go to **SQL Editor** and click **New query**.
3. Copy all of `supabase/upgrade-all.sql` and paste it in.
4. Click **Run** once.

`upgrade-all.sql` is one complete file for everything: base tables, profiles, vendor accounts, reviews, messages, recently viewed, enquiries, bookings, vendor views, plans, subscriptions, payments, roles, the developer role and photo storage rules. It is safe to run on a new database. It is also safe to run on an old database that missed upgrade-2, upgrade-3, upgrade-4 or upgrade-5. It keeps your existing data.

You do not need to run the older files (`schema.sql`, `upgrade-2.sql`, `upgrade-3.sql`, `upgrade-4.sql`, `upgrade-5.sql`) if you run `upgrade-all.sql`. If you already ran `upgrade-all.sql` before roles or the developer login table were added, run `upgrade-5.sql` and `upgrade-6.sql` once, or run the new `upgrade-all.sql` again.

## After the upgrade

1. Go to **Authentication > URL Configuration**. Add your site URL and your login page URL (for example `https://weddingdost.com/login/`).
2. Log in on the site once, so your profile row is created.
3. Make your account the admin. In the SQL Editor, replace the email and run:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

4. Add real vendors and venues from the admin panel. The site has no sample data.

## Developer account and roles

- The admin panel is at `/admin/`. Admin and developer accounts can open it.
- The developer panel is at `/developer/`. Only the `developer` role can open it.
- **Developer login table:** open **Table Editor > developers** and insert a row. Put a username (3 to 30 letters, numbers, `_`, `.` or `-`) and a password (at least 6 characters). Press Save. A trigger hashes the password and creates the matching Supabase login with the `developer` role. Then log in at `/developer/` with that username and password.
- To change the developer password, type a new plain password in the `password` column and save. Do not change the username; delete the row and add a new one if you need a new username.
- Only the Supabase dashboard can read or edit the `developers` table. The site cannot read it.
- In the developer panel you can create roles, give any role to any user, make a user an admin, delete users, and manage businesses, properties, messages and plans.
- Only a developer can change a role. System roles (`developer`, `admin`, `vendor`, `guest`) cannot be deleted.

## Tables

| Table | What it stores |
| --- | --- |
| `vendors` | Vendor profiles, services, packages, gallery, plan status fields |
| `venues` | Venue data |
| `profiles` | User profile, role (any code from `roles`), photo, notification settings |
| `roles` | Role list: system roles and custom roles made by a developer |
| `developers` | Developer login: username and hashed password (private table) |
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
