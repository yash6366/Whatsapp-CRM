# 07 — Database Architecture

## 1. Engine, Extensions & Migration System

- **Database**: Supabase PostgreSQL 17 (`supabase/config.toml`, `major_version = 17`).
- **Extensions**: `uuid-ossp` (`001:8`), `vector` (`pgvector`, `030:33`).
- **Custom Enum**: `account_role_enum AS ENUM ('owner', 'admin', 'agent', 'viewer')` (`017:53`).
- **Migrations**: **68** SQL files in `supabase/migrations/` numbered `001` through `070` (**`050` and `056` are skipped**).
- **CI Verification**: `.github/workflows/migrations.yml` runs `supabase db reset --local --no-seed` and executes 4 SQL verification suites (`verify-schema.sql`, `new-project-grants-before.sql`, `new-project-grants-after.sql`, `tenant-write-checks.sql`).
- **Connection Pooling**: Managed by Supabase (PostgREST / Supavisor). Application code uses `@supabase/supabase-js` stateless HTTP/REST calls and Supabase Realtime WebSockets rather than raw `pg` pools.

## 2. Complete Table Inventory (37 Tables in `public`, All RLS-Enabled)

### Multi-Tenancy, Auth & Team
1. **`accounts`** (`017`, `021`, `059`): Workspace tenant (`id`, `name`, `owner_user_id` FK `RESTRICT`, `default_currency`, `reply_target_minutes`). Trigger `enforce_account_identity_columns` (`047`).
2. **`account_invitations`** (`017`): SHA-256 `token_hash`, `role <> 'owner'`, `expires_at`, `accepted_at`, `accepted_by_user_id`.
3. **`profiles`** (`001`, `011`, `017`, `034`, `055`): `user_id` UNIQUE FK `auth.users`, `account_id`, `account_role`, `beta_features`, `avatar_url`. Trigger `enforce_profile_privilege_columns` (`055`) blocks client changes to `account_id`/`account_role`.
4. **`member_presence`** (`024`): `user_id` PK, `account_id`, `status ('online'|'away')`, `last_seen_at`. Written only via `touch_presence()` RPC.
5. **`notifications`** (`027`): `user_id`, `account_id`, `type ('conversation_assigned')`, `conversation_id`, `contact_id`, `read_at`. Column-level grant restricts `authenticated` `UPDATE` to `read_at` only (`027`, `064`).
6. **`api_keys`** (`026`): `account_id`, `key_prefix`, `key_hash` UNIQUE, `scopes TEXT[]`, `last_used_at`, `expires_at`, `revoked_at`.
7. **`webhook_endpoints`** (`028`): `account_id`, `url`, AES-256-GCM encrypted `secret`, `events TEXT[]`, `is_active`, `failure_count`.

### CRM Contacts & Pipelines
8. **`contacts`** (`001`, `017`, `022`, `040`, `063`): `account_id`, `phone`, generated `phone_normalized`, `wa_user_id` (BSUID), `wa_parent_user_id`, `wa_username`, `referral_source JSONB`, `referral_received_at`. Partial unique indexes on `(account_id, phone_normalized)` and `(account_id, wa_user_id)`.
9. **`tags`** (`001`, `017`): Account-scoped tags (`name`, `color`).
10. **`contact_tags`** (`001`, `017`): M2M `UNIQUE(contact_id, tag_id)`.
11. **`custom_fields`** (`001`, `017`): Account-scoped field definitions (`field_name`, `field_type`, `field_options`).
12. **`contact_custom_values`** (`001`, `017`): `UNIQUE(contact_id, custom_field_id)`.
13. **`contact_notes`** (`001`, `017`): Internal notes per contact.
14. **`pipelines`** (`001`, `017`): Sales pipelines per account.
15. **`pipeline_stages`** (`001`, `017`): Ordered stages (`pipeline_id`, `position`, `color`).
16. **`deals`** (`001`, `002`, `004`, `017`, `059`, `068`): Linked to `pipeline_id`, `stage_id`, `contact_id`, `conversation_id`, `assigned_to`. Trigger `deals_enforce_pipeline_account` (`068`) prevents cross-tenant pipeline/stage references; `deals_stamp_closed_at` (`059`).

### Inbox, Messaging & WhatsApp
17. **`conversations`** (`001`, `017`, `029`, `033`, `036`, `054`, `059`): `UNIQUE(account_id, contact_id)`, `status ('open'|'pending'|'closed')`, `assigned_agent_id`, `ai_autoreply_disabled`, `ai_reply_count`, `first_inbound_at`, `last_inbound_at`, `last_reply_at`, `closed_at`. Triggers `enforce_conversation_assignee_membership` (`055`), `notify_conversation_assigned` (`055`), `conversations_stamp_closed_at` (`059`).
18. **`messages`** (`001`, `009`, `010`, `033`, `035`, `037`, `039`, `042`, `059`, `066`, `069`): `UNIQUE(conversation_id, message_id)`, `sender_type ('customer'|'agent'|'bot')`, `content_type`, `status`, `error_code/title/details`, `ai_generated`. `UPDATE`/`DELETE` revoked from `anon, authenticated` (`066`); `INSERT` restricted to own `agent` messages.
19. **`message_reactions`** (`009`, `017`, `054`): `UNIQUE(message_id, actor_type, actor_id)` + partial unique on `actor_type = 'agent'`.
20. **`pending_message_statuses`** (`054`, `064`): Out-of-order Meta status buffer (`UNIQUE(account_id, wamid, status)`). `REVOKE ALL` from `anon, authenticated`.
21. **`whatsapp_config`** (`001`, `013`, `015`, `017`, `039`, `067`, `070`): One per account (`account_id` UNIQUE, `phone_number_id` UNIQUE), encrypted `access_token` & `verify_token`, `app_secret_binding`, `mirror_inbound_media`. Client `INSERT` revoked; `UPDATE` restricted to `mirror_inbound_media` only (`067`).
22. **`message_templates`** (`001`, `014`, `017`, `057`, `069`): `UNIQUE(account_id, name, language)`, `status`, `quality_score`, `meta_template_id`.
23. **`quick_replies`** (`035`, `048`): Text or interactive quick replies.

### Broadcasts, Automations, Flows & AI
24. **`broadcasts`** (`001`, `017`, `038`, `058`): Campaign metadata, aggregate counters, `delivery_locked_at`, `delivery_lease_until`.
25. **`broadcast_recipients`** (`001`, `003`, `004`, `038`): Per-contact status, `whatsapp_message_id` partial unique, `template_params JSONB`. Trigger `broadcast_recipient_aggregate_trigger` (`005`).
26. **`automations`** (`006`, `017`, `020`): Rule definitions (`trigger_type`, `trigger_config`, `is_active`).
27. **`automation_steps`** (`006`, `017`): Tree/ordered steps (`parent_step_id`, `branch 'yes'|'no'`, `position`).
28. **`automation_logs`** (`006`, `017`): Execution audit log (service-role write only).
29. **`automation_pending_executions`** (`006`, `017`, `045`, `051`, `065`): Parked `wait` (`pending`) and `wait_for_reply` (`awaiting_reply`) runs. Partial unique `(automation_id, contact_id, parked_step_id) WHERE status = 'pending'`.
30. **`flows`** (`010`, `017`, `020`): Chatbot flow definitions (`status`, `trigger_type`, `fallback_policy`).
31. **`flow_nodes`** (`010`, `016`, `017`, `069`): Graph nodes `UNIQUE(flow_id, node_key)`.
32. **`flow_runs`** (`010`, `017`, `052`): Active/completed state machine per contact (`idx_one_active_run_per_contact` partial unique, `transition_seq`).
33. **`flow_run_events`** (`010`, `017`): Append-only flow run event log.
34. **`ai_configs`** (`029`, `030`, `033`, `046`): One per account, encrypted `api_key` & `embeddings_api_key`, `provider`, `base_url` check.
35. **`ai_knowledge_documents`** (`030`): RAG source documents.
36. **`ai_knowledge_chunks`** (`030`): `fts` generated `tsvector` (GIN) + `embedding vector(1536)` (HNSW cosine).
37. **`ai_usage_log`** (`033`, `046`): Token usage (`prompt_tokens`, `completion_tokens`, `total_tokens`).

## 3. Private Storage Buckets (`069`)

All 3 buckets (`avatars`, `flow-media`, `chat-media`) have `public = FALSE`, scoped `SELECT`/`INSERT`/`UPDATE`/`DELETE` policies (`043`, `055`), and `normalize_storage_media_urls` triggers (`069`) rewriting legacy public URLs to `/api/media/<bucket>/<path>`.

## 4. Database Audit Findings

1. **Skipped migration numbers**: `050` and `056` do not exist.
2. **Unvalidated CHECK constraint**: `048_quick_reply_content_matches_kind.sql:5-8` created `quick_replies_content_matches_kind` as `NOT VALID` and never ran `VALIDATE CONSTRAINT`.
3. **Missing FK indexes**: `deals(contact_id)`, `deals(conversation_id)`, `broadcast_recipients(contact_id)`, `contact_notes(contact_id)`, `contact_custom_values(custom_field_id)`, `automation_pending_executions(log_id)`, `notifications(conversation_id)`, `ai_usage_log(conversation_id)`, `conversations(assigned_agent_id)`.
4. **Orphan / Cascade risks**:
   - `conversations.assigned_agent_id` has no FK to `auth.users(id)`.
   - `automation_pending_executions.parked_step_id` has no FK to `automation_steps(id)`.
   - `deals.conversation_id` (`NO ACTION`) blocks deleting a conversation that has a linked deal; `deals.stage_id` (`NO ACTION`) can conflict with `pipelines` cascade deletion.
5. **Cross-tenant FK gaps**: Unlike `deals.(pipeline_id, stage_id)` (`068`), `deals.(contact_id, conversation_id)`, `conversations.contact_id`, `contact_tags.tag_id`, `contact_custom_values.custom_field_id`, `broadcast_recipients.contact_id`, and `flow_runs.(flow_id, contact_id, conversation_id)` lack DB-level same-account triggers.
6. **Grant inconsistency**: `touch_presence` (`024:56`) lacks `REVOKE ALL FROM PUBLIC` (still guarded by `auth.uid() IS NULL`). `064` leaves `INSERT` on `automation_logs`, `flow_runs`, `flow_run_events`, `ai_usage_log` granted to `authenticated` (relies on RLS having no `INSERT` policy).
7. **TypeScript drift (`src/types/index.ts`)**: 13 tables (`flows`, `flow_*`, `ai_*`, `api_keys`, `webhook_endpoints`, `member_presence`, `automation_pending_executions`, `pending_message_statuses`) have no interface in `src/types/index.ts`, and several existing interfaces omit `account_id`, `updated_at`, `default_currency`, `reply_target_minutes`, `closed_at`, or `app_secret_binding`.
