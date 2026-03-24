-- ============================================
-- FIXLY AI - FULL RESET
-- Drops all tables, functions, and recreates from scratch.
-- Run this ONLY when you want a completely fresh database.
-- After running this, delete all users from Authentication > Users.
-- ============================================

-- Drop all existing tables (in dependency order)
DROP TABLE IF EXISTS classification_feedback CASCADE;
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS chat_conversations CASCADE;
DROP TABLE IF EXISTS activity_log CASCADE;
DROP TABLE IF EXISTS agent_runs CASCADE;
DROP TABLE IF EXISTS user_permissions CASCADE;
DROP TABLE IF EXISTS kb_articles CASCADE;
DROP TABLE IF EXISTS tickets CASCADE;
DROP TABLE IF EXISTS integrations CASCADE;
DROP TABLE IF EXISTS invitations CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS update_updated_at() CASCADE;
DROP FUNCTION IF EXISTS match_tickets(VECTOR, FLOAT, INT, UUID) CASCADE;
DROP FUNCTION IF EXISTS match_kb_articles(VECTOR, FLOAT, INT, UUID) CASCADE;
DROP FUNCTION IF EXISTS public.get_my_role() CASCADE;
DROP FUNCTION IF EXISTS public.get_my_org_id() CASCADE;
DROP FUNCTION IF EXISTS public.is_org_member(UUID) CASCADE;
DROP FUNCTION IF EXISTS public.is_org_admin() CASCADE;

-- ============================================
-- Enable required extensions
-- ============================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- ============================================
-- UTILITY FUNCTION (no table dependencies)
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- TABLES
-- ============================================

-- ORGANIZATIONS
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  industry TEXT,
  size TEXT,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- PROFILES (extends auth.users, no PII duplication)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'agent'
    CHECK (role IN ('owner', 'admin', 'manager', 'agent', 'viewer')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_profiles_org ON profiles(organization_id);

-- INTEGRATIONS
CREATE TABLE integrations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL
    CHECK (provider IN ('freshdesk', 'zendesk', 'jira', 'servicenow')),
  name TEXT NOT NULL,
  config JSONB DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'disconnected'
    CHECK (status IN ('connected', 'disconnected', 'error', 'syncing')),
  last_sync_at TIMESTAMPTZ,
  error_message TEXT,
  tickets_synced INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_integrations_org ON integrations(organization_id);

-- TICKETS
CREATE TABLE tickets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  integration_id UUID NOT NULL REFERENCES integrations(id) ON DELETE CASCADE,
  external_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'pending', 'resolved', 'closed', 'escalated')),
  priority TEXT NOT NULL DEFAULT 'p3'
    CHECK (priority IN ('p1', 'p2', 'p3', 'p4')),
  category TEXT,
  subcategory TEXT,
  ai_confidence FLOAT,
  ai_classification JSONB,
  requester_email TEXT NOT NULL,
  requester_name TEXT,
  assigned_agent TEXT,
  assigned_group TEXT,
  source TEXT NOT NULL DEFAULT 'unknown',
  custom_fields JSONB DEFAULT '{}',
  embedding VECTOR(1536),
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(organization_id, integration_id, external_id)
);

CREATE INDEX idx_tickets_org ON tickets(organization_id);
CREATE INDEX idx_tickets_status ON tickets(organization_id, status);
CREATE INDEX idx_tickets_priority ON tickets(organization_id, priority);
CREATE INDEX idx_tickets_category ON tickets(organization_id, category);
CREATE INDEX idx_tickets_created ON tickets(organization_id, created_at DESC);
CREATE INDEX idx_tickets_external ON tickets(integration_id, external_id);

-- CHAT CONVERSATIONS
CREATE TABLE chat_conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT DEFAULT 'New Conversation',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_chat_conv_user ON chat_conversations(user_id);

-- CHAT MESSAGES
CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_conv ON chat_messages(conversation_id, created_at);

-- KNOWLEDGE BASE ARTICLES
CREATE TABLE kb_articles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT,
  tags TEXT[] DEFAULT '{}',
  status TEXT DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'archived')),
  source_ticket_ids UUID[] DEFAULT '{}',
  embedding VECTOR(1536),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_kb_articles_org ON kb_articles(organization_id);

-- ACTIVITY LOG
CREATE TABLE activity_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  ticket_id UUID REFERENCES tickets(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  description TEXT NOT NULL,
  actor TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_activity_org ON activity_log(organization_id, created_at DESC);

-- CLASSIFICATION FEEDBACK
CREATE TABLE classification_feedback (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  original_classification JSONB NOT NULL,
  corrected_classification JSONB NOT NULL,
  feedback_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- AGENT RUNS
CREATE TABLE agent_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  ticket_id TEXT NOT NULL,
  agent_type TEXT NOT NULL
    CHECK (agent_type IN ('resolution', 'triage', 'response')),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  input_data JSONB DEFAULT '{}',
  result JSONB DEFAULT '{}',
  confidence FLOAT,
  executed_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_agent_runs_org ON agent_runs(organization_id);
CREATE INDEX idx_agent_runs_ticket ON agent_runs(ticket_id);
CREATE INDEX idx_agent_runs_status ON agent_runs(organization_id, status);

-- USER PERMISSIONS
CREATE TABLE user_permissions (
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

CREATE INDEX idx_user_permissions_profile ON user_permissions(profile_id);

-- INVITATIONS
CREATE TABLE invitations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'agent'
    CHECK (role IN ('admin', 'manager', 'agent', 'viewer')),
  invited_by UUID NOT NULL REFERENCES auth.users(id),
  token TEXT UNIQUE NOT NULL DEFAULT encode(gen_random_bytes(32), 'hex'),
  accepted_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ DEFAULT NOW() + INTERVAL '7 days',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_invitations_org ON invitations(organization_id);
CREATE INDEX idx_invitations_token ON invitations(token);
CREATE INDEX idx_invitations_email ON invitations(email);

-- ============================================
-- HELPER FUNCTIONS (SECURITY DEFINER)
-- Must come AFTER tables since plpgsql validates references
-- ============================================
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER STABLE
AS $$
BEGIN
  RETURN (SELECT role FROM public.profiles WHERE id = auth.uid());
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_org_id()
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER STABLE
AS $$
BEGIN
  RETURN (SELECT organization_id FROM public.profiles WHERE id = auth.uid());
END;
$$;

CREATE OR REPLACE FUNCTION public.is_org_member(org_id uuid)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER STABLE
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND organization_id = org_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_org_admin()
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER STABLE
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('owner', 'admin')
  );
END;
$$;

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE kb_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE classification_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;

-- ── Organizations ──
CREATE POLICY "Authenticated users can create organizations" ON organizations
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can view own organization" ON organizations
  FOR SELECT USING (id = public.get_my_org_id());

CREATE POLICY "Admins can update organization" ON organizations
  FOR UPDATE USING (id = public.get_my_org_id() AND public.is_org_admin());

-- ── Profiles ──
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "Users can view org members" ON profiles
  FOR SELECT USING (organization_id = public.get_my_org_id());

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (
    id = auth.uid()
    AND role IN ('owner', 'agent', 'viewer')
  );

CREATE POLICY "Admins can insert profiles" ON profiles
  FOR INSERT WITH CHECK (
    public.is_org_admin()
    AND organization_id = public.get_my_org_id()
  );

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (
    id = auth.uid()
    AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
  );

CREATE POLICY "Admins can update any profile" ON profiles
  FOR UPDATE USING (
    public.is_org_admin()
    AND organization_id = public.get_my_org_id()
  );

-- ── Integrations ──
CREATE POLICY "Org members can view integrations" ON integrations
  FOR SELECT USING (public.is_org_member(organization_id));

CREATE POLICY "Admins can manage integrations" ON integrations
  FOR ALL USING (
    public.is_org_member(organization_id)
    AND public.is_org_admin()
  );

-- ── Tickets ──
CREATE POLICY "Org members can view tickets" ON tickets
  FOR SELECT USING (public.is_org_member(organization_id));

CREATE POLICY "Org agents can insert tickets" ON tickets
  FOR INSERT WITH CHECK (
    public.is_org_member(organization_id)
    AND public.get_my_role() IN ('owner', 'admin', 'manager', 'agent')
  );

CREATE POLICY "Agents can update tickets" ON tickets
  FOR UPDATE USING (
    public.is_org_member(organization_id)
    AND public.get_my_role() IN ('owner', 'admin', 'manager', 'agent')
  );

CREATE POLICY "Admins can delete tickets" ON tickets
  FOR DELETE USING (
    public.is_org_member(organization_id) AND public.is_org_admin()
  );

-- ── Chat Conversations ──
CREATE POLICY "Users can view own conversations" ON chat_conversations
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can create conversations" ON chat_conversations
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own conversations" ON chat_conversations
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY "Users can delete own conversations" ON chat_conversations
  FOR DELETE USING (user_id = auth.uid());

-- ── Chat Messages ──
CREATE POLICY "Users can view own messages" ON chat_messages
  FOR SELECT USING (
    conversation_id IN (SELECT id FROM chat_conversations WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can insert own messages" ON chat_messages
  FOR INSERT WITH CHECK (
    conversation_id IN (SELECT id FROM chat_conversations WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can delete own messages" ON chat_messages
  FOR DELETE USING (
    conversation_id IN (SELECT id FROM chat_conversations WHERE user_id = auth.uid())
  );

-- ── KB Articles ──
CREATE POLICY "Org members can view articles" ON kb_articles
  FOR SELECT USING (public.is_org_member(organization_id));

CREATE POLICY "Managers can manage articles" ON kb_articles
  FOR ALL USING (
    public.is_org_member(organization_id)
    AND public.get_my_role() IN ('owner', 'admin', 'manager')
  );

-- ── Activity Log ──
CREATE POLICY "Org members can view activity" ON activity_log
  FOR SELECT USING (public.is_org_member(organization_id));

CREATE POLICY "Org members can insert activity" ON activity_log
  FOR INSERT WITH CHECK (public.is_org_member(organization_id));

-- ── Classification Feedback ──
CREATE POLICY "Org members can view feedback" ON classification_feedback
  FOR SELECT USING (public.is_org_member(organization_id));

CREATE POLICY "Agents can create feedback" ON classification_feedback
  FOR INSERT WITH CHECK (
    public.is_org_member(organization_id)
    AND public.get_my_role() IN ('owner', 'admin', 'manager', 'agent')
  );

-- ── Agent Runs ──
CREATE POLICY "Org members can view agent runs" ON agent_runs
  FOR SELECT USING (public.is_org_member(organization_id));

CREATE POLICY "Agents+ can create agent runs" ON agent_runs
  FOR INSERT WITH CHECK (
    public.is_org_member(organization_id)
    AND public.get_my_role() IN ('owner', 'admin', 'manager', 'agent')
  );

-- ── User Permissions ──
CREATE POLICY "Users can view own permissions" ON user_permissions
  FOR SELECT USING (profile_id = auth.uid());

CREATE POLICY "Admins can view org permissions" ON user_permissions
  FOR SELECT USING (
    public.is_org_member(organization_id) AND public.is_org_admin()
  );

CREATE POLICY "Admins can manage permissions" ON user_permissions
  FOR ALL USING (
    public.is_org_member(organization_id) AND public.is_org_admin()
  );

-- ── Invitations ──
CREATE POLICY "Admins can manage invitations" ON invitations
  FOR ALL USING (
    public.is_org_member(organization_id) AND public.is_org_admin()
  );

-- ============================================
-- TRIGGERS
-- ============================================
CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_integrations_updated_at BEFORE UPDATE ON integrations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_tickets_updated_at BEFORE UPDATE ON tickets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_chat_conv_updated_at BEFORE UPDATE ON chat_conversations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_kb_articles_updated_at BEFORE UPDATE ON kb_articles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_user_permissions_updated_at BEFORE UPDATE ON user_permissions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================
-- VECTOR SIMILARITY SEARCH FUNCTIONS
-- ============================================
CREATE OR REPLACE FUNCTION match_tickets(
  query_embedding VECTOR(1536),
  match_threshold FLOAT,
  match_count INT,
  org_id UUID
)
RETURNS TABLE (
  id UUID,
  subject TEXT,
  description TEXT,
  category TEXT,
  similarity FLOAT
)
LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT
    t.id, t.subject, t.description, t.category,
    1 - (t.embedding <=> query_embedding) AS similarity
  FROM tickets t
  WHERE t.organization_id = org_id
    AND t.embedding IS NOT NULL
    AND 1 - (t.embedding <=> query_embedding) > match_threshold
  ORDER BY t.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

CREATE OR REPLACE FUNCTION match_kb_articles(
  query_embedding VECTOR(1536),
  match_threshold FLOAT,
  match_count INT,
  org_id UUID
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  content TEXT,
  category TEXT,
  similarity FLOAT
)
LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT
    a.id, a.title, a.content, a.category,
    1 - (a.embedding <=> query_embedding) AS similarity
  FROM kb_articles a
  WHERE a.organization_id = org_id
    AND a.embedding IS NOT NULL
    AND a.status = 'published'
    AND 1 - (a.embedding <=> query_embedding) > match_threshold
  ORDER BY a.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
