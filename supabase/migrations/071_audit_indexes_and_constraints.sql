-- 071: Audit hardening — missing FK indexes, pg_trgm contact search indexes,
-- validate 048 constraint, and explicit touch_presence execute grants.

-- 1. Missing foreign-key & hot-path indexes
CREATE INDEX IF NOT EXISTS idx_deals_contact_id
  ON deals (contact_id)
  WHERE contact_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_deals_conversation_id
  ON deals (conversation_id)
  WHERE conversation_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_broadcast_recipients_contact_id
  ON broadcast_recipients (contact_id)
  WHERE contact_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_contact_notes_contact_id
  ON contact_notes (contact_id);

CREATE INDEX IF NOT EXISTS idx_contact_custom_values_field_id
  ON contact_custom_values (custom_field_id);

CREATE INDEX IF NOT EXISTS idx_automation_pending_log_id
  ON automation_pending_executions (log_id)
  WHERE log_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_conversation_id
  ON notifications (conversation_id)
  WHERE conversation_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_ai_usage_log_conversation_id
  ON ai_usage_log (conversation_id)
  WHERE conversation_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_conversations_assigned_agent_id
  ON conversations (assigned_agent_id)
  WHERE assigned_agent_id IS NOT NULL;

-- 2. Trigram GIN indexes for ILIKE '%...%' contact search (filter_contacts_by_tags)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS idx_contacts_name_trgm
  ON contacts USING gin (name gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_contacts_phone_trgm
  ON contacts USING gin (phone gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_contacts_email_trgm
  ON contacts USING gin (email gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_contacts_company_trgm
  ON contacts USING gin (company gin_trgm_ops);

-- 3. Validate constraint added as NOT VALID in migration 048
ALTER TABLE quick_replies
  VALIDATE CONSTRAINT quick_replies_content_matches_kind;

-- 4. Explicit execute grant for touch_presence (match 044/061 pattern)
REVOKE ALL ON FUNCTION touch_presence(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION touch_presence(TEXT) TO authenticated;
