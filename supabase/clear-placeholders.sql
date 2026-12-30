-- Remove the old sample vendors and venues from Supabase. Run once in the SQL Editor.
-- Messages, reviews, profiles and the app link requests are not touched.
delete from public.vendors;
delete from public.venues;
