-- Add permissions JSONB column to profiles
-- Stores feature access as {"tickets": true, "chatbot": true, "analytics": false, ...}
-- NULL means all access (for owners/admins)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT NULL;
