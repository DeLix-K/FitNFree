-- Storage bucket limits: size and file-type allow-lists for the two public buckets.
-- Run in the Supabase SQL Editor (project fuhvcclwsbltqvribpsq). Safe to run twice. NOT run yet (2026-12-21).
--
-- Why: both buckets are public (anyone with an object URL can open it) and neither had a size or type limit, so a
-- signed-in user could upload any file, of any size, and have it served from your project's address.
-- Existing files are not touched; the limits apply to new uploads only.
--
-- AFTER RUNNING, test on a real phone (these are the two uploads the app makes):
--   1. Log a meal WITH a photo (camera and library). If this fails, the picker is sending a type missing below.
--   2. As a trainer, upload an intro video (up to 30 seconds) and a profile image.
-- To undo a limit that blocks a real upload, set both columns back to null for that bucket.

update storage.buckets
   set file_size_limit = 10485760,   -- 10 MB
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
 where id = 'meal-photos';

update storage.buckets
   set file_size_limit = 104857600,  -- 100 MB (the app records at most 30 seconds)
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif',
                                  'video/mp4', 'video/quicktime', 'video/x-m4v']
 where id = 'trainer-media';

-- Check:
--   select id, public, file_size_limit, allowed_mime_types from storage.buckets where id in ('meal-photos', 'trainer-media');
