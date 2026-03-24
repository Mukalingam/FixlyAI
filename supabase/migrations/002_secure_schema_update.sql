-- ============================================
-- Fixly AI - Secure Schema Update
-- Applies Supabase security best practices:
-- 1. No PII duplication from auth.users (email removed from profiles)
-- 2. SECURITY DEFINER helper functions to avoid RLS recursion
-- 3. Role-locked UPDATE policies to prevent privilege escalation
-- 4. Safe INSERT policies with constrained defaults
-- 5. Agent runs table for AI agent execution tracking
-- 6. User permissions table for feature-level access control
-- ============================================

-- ============================================
-- HELPER FUNCTIONS (SECURITY DEFINER)
-- These bypass RLS internally to avoid recursion
-- ============================================

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.get_my_org_id()
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT organization_id FROM public.profiles WHERE id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(org_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND organization_id = org_id
  )
$$;

CREATE OR REPLACE FUNCTION public.is_org_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('owner', 'admin')
  )
$$;

-- ============================================
-- PROFILES: Remove email (use auth.users instead)
-- ============================================
-- If email column exists, drop it (it's in auth.users)
-- Note: Run this only if profiles table exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'email'
  ) THEN
    ALTER TABLE public.profiles DROP COLUMN email;
  END IF;
END $$;

-- ============================================
-- AI AGENT RUNS (new table)
-- ============================================
CREATE TABLE IF NOT EXISTS agent_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  ticket_id TEXT NOT NULL,
  agent_type TEXT NOT NULL CHECK (agent_type IN ('resolution', 'triage', 'response')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  input_data JSONB DEFAULT '{}',
  result JSONB DEFAULT '{}',
  confidence FLOAT,
  executed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_agent_runs_org ON agent_runs(organization_id);
CREATE INDEX IF NOT EXISTS idx_agent_runs_ticket ON agent_runs(ticket_id);

ALTER TABLE agent_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members can view agent runs" ON agent_runs
  FOR SELECT USING (public.is_org_member(organization_id));

CREATE POLICY "Agents+ can create agent runs" ON agent_runs
  FOR INSERT WITH CHECK (
    public.is_org_member(organization_id)
    AND public.get_my_role() IN ('owner', 'admin', 'manager', 'agent')
  );

-- ============================================
-- USER PERMISSIONS (feature-level access)
-- ============================================
CREATE TABLE IF NOT EXISTS user_permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  feature TEXT NOT NULL CHECK (feature IN (
    'tickets', 'chatbot', 'analytics', 'knowledge_base',
    'integrations', 'agents', 'settings', 'user_management'
  )),
  can_read BOOLEAN DEFAULT true,
  can_write BOOLEAN DEFAULT false,
  can_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(profile_id, feature)
);

CREATE INDEX IF NOT EXISTS idx_user_permissions_profile ON user_permissions(profile_id);

ALTER TABLE user_permissions ENABLE ROW LEVEL SECURITY;

-- Users can view their own permissions
CREATE POLICY "Users can view own permissions" ON user_permissions
  FOR SELECT USING (profile_id = auth.uid());

-- Admins can view all permissions in their org
CREATE POLICY "Admins can view org permissions" ON user_permissions
  FOR SELECT USING (
    public.is_org_member(organization_id) AND public.is_org_admin()
  );

-- Only admins can manage permissions
CREATE POLICY "Admins can manage permissions" ON user_permissions
  FOR ALL USING (
    public.is_org_member(organization_id) AND public.is_org_admin()
  );

-- ============================================
-- SECURE RLS POLICIES (replacing existing weak ones)
-- ============================================

-- Drop and recreate profiles UPDATE policy to prevent role escalation
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT role FROM public.profiles WHERE id = auth.uid())
  );

-- Only org owners/admins can change roles
DROP POLICY IF EXISTS "Admins can update any profile" ON profiles;
CREATE POLICY "Admins can update any profile" ON profiles
  FOR UPDATE USING (
    public.is_org_admin()
    AND organization_id = public.get_my_org_id()
  );

-- Constrained INSERT for profiles (new users can only self-create with 'agent' role)
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (
    id = auth.uid()
    AND role IN ('agent', 'viewer')
  );

-- Admins can insert profiles with any role
CREATE POLICY "Admins can insert profiles" ON profiles
  FOR INSERT WITH CHECK (
    public.is_org_admin()
    AND organization_id = public.get_my_org_id()
  );

-- ============================================
-- UPDATED AT TRIGGERS for new tables
-- ============================================
CREATE TRIGGER update_user_permissions_updated_at
  BEFORE UPDATE ON user_permissions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================
-- INVITATIONS TABLE (for user management)
-- ============================================
CREATE TABLE IF NOT EXISTS invitations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'agent' CHECK (role IN ('admin', 'manager', 'agent', 'viewer')),
  invited_by UUID NOT NULL REFERENCES auth.users(id),
  token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
  accepted_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '7 days',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invitations_org ON invitations(organization_id);
CREATE INDEX IF NOT EXISTS idx_invitations_token ON invitations(token);

ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;

-- Only admins can manage invitations
CREATE POLICY "Admins can manage invitations" ON invitations
  FOR ALL USING (
    public.is_org_member(organization_id) AND public.is_org_admin()
  );

-- Invited users can view their own invitation by token (handled server-side with service role)
