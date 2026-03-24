-- Add email column if it doesn't exist
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email TEXT;

-- Backfill email from auth.users for any profiles where email is null or empty
UPDATE profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id
AND (p.email IS NULL OR p.email = '');

-- Ensure permissions column exists
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT NULL;
