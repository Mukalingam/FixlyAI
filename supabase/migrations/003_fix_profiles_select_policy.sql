-- ============================================
-- Fix recursive SELECT policy on profiles
-- The original policy queries profiles to check org membership,
-- which causes infinite recursion in RLS evaluation.
-- Replace with a non-recursive policy using SECURITY DEFINER helper.
-- ============================================

-- Drop the recursive SELECT policy
DROP POLICY IF EXISTS "Users can view org members" ON profiles;

-- Users can always read their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (id = auth.uid());

-- Users can view other profiles in their org (non-recursive via helper)
CREATE POLICY "Users can view org members" ON profiles
  FOR SELECT USING (organization_id = public.get_my_org_id());
