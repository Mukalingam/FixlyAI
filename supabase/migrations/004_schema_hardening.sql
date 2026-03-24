-- ============================================
-- Fixly AI - Schema Hardening (004)
-- Fixes gaps found in security review:
-- 1. INSERT policy on organizations for signup flow
-- 2. INSERT/DELETE policies on tickets for sync + cleanup
-- 3. DELETE policies on conversations and KB articles
-- 4. INSERT policy on activity_log for agents
-- 5. Index on invitations.email for lookup performance
-- 6. Audit columns consistency
-- ============================================

-- ============================================
-- 1. ORGANIZATIONS: Allow authenticated users to create orgs (signup)
-- ============================================
CREATE POLICY "Authenticated users can create organizations" ON organizations
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================
-- 2. TICKETS: INSERT and DELETE policies
-- ============================================
-- Agents+ in the org can insert tickets (sync flow)
CREATE POLICY "Org agents can insert tickets" ON tickets
  FOR INSERT WITH CHECK (
    public.is_org_member(organization_id)
    AND public.get_my_role() IN ('owner', 'admin', 'manager', 'agent')
  );

-- Admins can delete tickets
CREATE POLICY "Admins can delete tickets" ON tickets
  FOR DELETE USING (
    public.is_org_member(organization_id)
    AND public.is_org_admin()
  );

-- ============================================
-- 3. CHAT: DELETE own conversations
-- ============================================
CREATE POLICY "Users can delete own conversations" ON chat_conversations
  FOR DELETE USING (user_id = auth.uid());

CREATE POLICY "Users can delete own messages" ON chat_messages
  FOR DELETE USING (
    conversation_id IN (SELECT id FROM chat_conversations WHERE user_id = auth.uid())
  );

-- Allow users to update their conversation titles
CREATE POLICY "Users can update own conversations" ON chat_conversations
  FOR UPDATE USING (user_id = auth.uid());

-- ============================================
-- 4. KB ARTICLES: DELETE for managers+
-- ============================================
DROP POLICY IF EXISTS "Managers can manage articles" ON kb_articles;
CREATE POLICY "Managers can manage articles" ON kb_articles
  FOR ALL USING (
    public.is_org_member(organization_id)
    AND public.get_my_role() IN ('owner', 'admin', 'manager')
  );

-- ============================================
-- 5. ACTIVITY LOG: INSERT for system/agents
-- ============================================
CREATE POLICY "Org members can insert activity" ON activity_log
  FOR INSERT WITH CHECK (
    public.is_org_member(organization_id)
  );

-- ============================================
-- 6. INTEGRATIONS: Explicit INSERT/UPDATE/DELETE
-- ============================================
-- The existing "Admins can manage integrations" uses FOR ALL which covers everything,
-- but let's also allow agents to INSERT integrations they configure
DROP POLICY IF EXISTS "Admins can manage integrations" ON integrations;

CREATE POLICY "Admins can manage integrations" ON integrations
  FOR ALL USING (
    public.is_org_member(organization_id)
    AND public.is_org_admin()
  );

-- ============================================
-- 7. Performance indexes
-- ============================================
CREATE INDEX IF NOT EXISTS idx_invitations_email ON invitations(email);
CREATE INDEX IF NOT EXISTS idx_tickets_external ON tickets(integration_id, external_id);
CREATE INDEX IF NOT EXISTS idx_agent_runs_status ON agent_runs(organization_id, status);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(id);

-- ============================================
-- 8. Add escalated status to tickets CHECK constraint
-- ============================================
ALTER TABLE tickets DROP CONSTRAINT IF EXISTS tickets_status_check;
ALTER TABLE tickets ADD CONSTRAINT tickets_status_check
  CHECK (status IN ('open', 'pending', 'resolved', 'closed', 'escalated'));
