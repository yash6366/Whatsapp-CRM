# 06 — Backend Architecture

## 1. Request Pipeline & Middleware

- **Middleware (`src/middleware.ts`)**: Runs on all non-static routes. Creates an SSR Supabase client, calls `supabase.auth.getUser()` to validate/refresh JWTs, copies refreshed cookies onto any redirect/401 response via `withRefreshedCookies()`, redirects authed users from `/login|/signup|/forgot-password`, protects 10 dashboard prefixes, and rejects unauthenticated `/api/whatsapp/*` requests (except paths containing `/webhook`).
- **Route Handlers (`src/app/api/**`)**: 59 route files organized into 10 namespaces (`account`, `ai`, `automations`, `contacts`, `flows`, `health`, `invitations`, `media`, `quick-replies`, `v1`, `whatsapp`).

## 2. Authorization & Tenant Isolation Patterns

- **Session Auth Helpers (`src/lib/auth/account-context.ts` & role helpers)**:
  - `getCurrentAccount()` resolves `{ userId, accountId, accountRole }` from `profiles`.
  - `requireRole('agent' | 'admin' | 'owner')` enforces hierarchical RBAC (`viewer < agent < admin < owner`).
  - `requireOwnership()` is used on several `/api/flows/[id]` routes in addition to RLS.
- **Public API Auth (`src/lib/auth/api-context.ts`)**:
  - `requireApiKey(request, scope?)` extracts `Bearer wacrm_live_*`, hashes with SHA-256, looks up `api_keys` via `supabaseAdmin()`, enforces `publicApi` rate limit (120/min/key), verifies `revoked_at` / `expires_at` and scope, and updates `last_used_at` in `after()`.
- **Service-Role Client (`supabaseAdmin()`)**: Used by webhooks, cron jobs, `/api/v1/*`, `automations/engine.ts`, `flows/engine.ts`, `ai/auto-reply.ts`, and `media/[bucket]/[...path]`. Tenant isolation is enforced by explicit `account_id` filtering and guards such as `assertConversationInAccount()` (`src/lib/whatsapp/conversation-scope.ts:33-50`).

## 3. Core Backend Engines

- **WhatsApp Send & Webhook Engine (`src/lib/whatsapp/`)**:
  - `sendMessageToConversation` (`send-message.ts`): Supports E.164 phone + BSUID, retries `phoneVariants` on Meta recipient-not-allowed errors, auto-updates contact phone, inserts `messages`, applies `pending_message_statuses`, updates conversation preview, and pauses active `flow_runs` (`paused_by_agent`).
  - `engine-send.ts`: Shared send path for Automations & Flows (enforces `assertConversationInAccount`).
  - `mirror-inbound-media.ts`: Best-effort inbound Meta media download (16 MiB cap) to private `chat-media` bucket.
- **Automation Engine (`src/lib/automations/engine.ts`)**:
  - Evaluates triggers (`new_message_received`, `keyword_match`, `contact_created`, `tag_added`, `manual`), executes linear/branched steps (`if_else`, `wait`, `send_template`, `send_buttons`, `send_list`, `add_tag`, `create_deal`, `send_webhook`), and parks `wait` / `wait_for_reply` in `automation_pending_executions` for `/api/automations/cron`.
- **Flow Engine (`src/lib/flows/engine.ts`)**:
  - Stateful graph state machine (`flow_runs` + `flow_run_events`) with optimistic concurrency (`transition_seq`), inbound `meta_message_id` dedupe, reprompt/timeout fallback policies, and `/api/flows/cron` timeout sweeper.
- **AI & RAG Engine (`src/lib/ai/`)**:
  - `dispatchInboundToAiReply` (`auto-reply.ts`): Gated by active config, no conflicting automations, no assigned agent, `!ai_autoreply_disabled`, `ai_reply_count < max`, and 30/min per-account rate limit. Claims slot atomically via `claim_ai_reply_slot` RPC.
  - `knowledge.ts`: Chunks docs, embeds in batches of 96 (`text-embedding-3-small`), and retrieves via hybrid `match_ai_knowledge_semantic` + `match_ai_knowledge_fts`.
- **Outbound Webhooks (`src/lib/webhooks/`)**:
  - `dispatchWebhookEvent` signs payloads with `X-Wacrm-Signature` (`t=...,v1=...`), validates URLs against `isDeliverableUrl` (blocking private/metadata IPs), connects via `pinnedFetch` (`undici` DNS-pinned connector), and auto-disables after 15 consecutive failures (`record_webhook_failure` RPC).

## 4. Architectural Violations & Backend Issues

1. **Cross-tenant `create_deal` gap (`src/lib/automations/engine.ts:968-994`)**: `create_deal` inserts `pipeline_id` and `stage_id` from `step_config` without verifying they belong to `automation.account_id` (mitigated at DB level by trigger `deals_enforce_pipeline_account` in migration `068`, but unvalidated in app code).
2. **Circular dependency avoidance via duplication**: `automations/engine.ts:842-877` duplicates `tag_added` chain depth logic from `src/lib/contacts/tag-events.ts`.
3. **Uncaught `decrypt()` exceptions**: `send-message.ts:276`, `broadcast-core.ts:129`, and `broadcast-resume.ts:261` do not wrap `decrypt(config.access_token)` in `try/catch` to map `DecryptionError` to domain errors.
4. **Missing `AbortSignal.timeout` on several Meta API calls (`src/lib/whatsapp/meta-api.ts`)**: `postToMessagesEndpoint`, `submitMessageTemplate`, `getMediaUrl`, etc. lack fetch timeouts.
5. **Inconsistent internal API envelopes & raw `error.message` leaks**: 16 internal route files return raw Supabase `error.message` on 500s; 4 WhatsApp routes call `request.json()` without `try/catch`; 14 dynamic `[id]` routes lack UUID format validation.
