# 21 — Recommendations & Roadmap

## Phase 1: Immediate Security & Stability Fixes (P1 / Quick Wins)
1. **Cap `POST /api/whatsapp/broadcast` recipients** (`MAX_RECIPIENTS = 1000`) and validate `recipient.phone` types (`src/app/api/whatsapp/broadcast/route.ts:99-108`).
2. **Require `requireRole('admin')`** on `GET /api/whatsapp/config/verify-registration`.
3. **Add `try/catch` around `request.json()`** in the 4 WhatsApp routes and **UUID validation** across all 14 dynamic `[id]` routes.
4. **Sanitize 500 error responses** across the 16 internal API routes that currently return raw Supabase `error.message`.
5. **Fix `mcp-server/src/client.ts:80-87`** to throw a structured `WacrmApiError` on non-JSON 2xx responses, add `AbortSignal.timeout`, and align `write.ts` `send_message` schema with `/api/v1/messages`.
6. **Add `AbortSignal.timeout`** to all `fetch()` calls in `src/lib/whatsapp/meta-api.ts`.

## Phase 2: Database & Backend Hardening
1. **Add missing FK indexes** (`deals(contact_id)`, `deals(conversation_id)`, `broadcast_recipients(contact_id)`, `contact_notes(contact_id)`, `conversations(assigned_agent_id)`, `notifications(conversation_id)`, `ai_usage_log(conversation_id)`) and `pg_trgm` GIN indexes for `contacts` search.
2. **Validate `quick_replies_content_matches_kind`** (`048`), add `REVOKE ALL FROM PUBLIC` on `touch_presence`, and add `ON DELETE SET NULL` to `deals.conversation_id` + `conversations.assigned_agent_id` FK.
3. **Wrap `decrypt(config.access_token)`** in `send-message.ts`, `broadcast-core.ts`, and `broadcast-resume.ts` to return clean domain errors.
4. **Fix `create_deal` in `automations/engine.ts`** to verify `pipeline_id`/`stage_id` belong to `account_id`, and support BSUID contacts in `broadcast-resume.ts`.

## Phase 3: Frontend Polish & Refactoring
1. **Add `/flows` and `/agents`** to `pageTitles` in `src/components/layout/header.tsx`.
2. **Replace `dangerouslySetInnerHTML`** in `whatsapp-config.tsx` and `import-modal.tsx` with `next-intl` `t.rich(...)`.
3. **Replace `window.confirm()`** with `AlertDialog` in the 4 remaining files, surface query errors in `pipelines/page.tsx` and `contacts/page.tsx`, and remove unused `radio-group.tsx` / `separator.tsx`.
4. **Consolidate duplicated code**: `ROLE_CHIP`/`ROLE_META`, `tag_added` chain dispatch (`tag-chain.ts` vs `automations/engine.ts`), and `src/types/index.ts` schema types (generate via `supabase gen types typescript`).

## Phase 4: Scalability & Operations
1. **Distributed Rate Limiting**: Replace in-memory `Map` in `src/lib/rate-limit.ts` with Redis/Upstash when scaling beyond 1 instance.
2. **Webhook Endpoints UI**: Add a Settings tab for managing `webhook_endpoints` (currently `/api/v1/webhooks` only).
3. **Enforce CSP**: Flip `Content-Security-Policy-Report-Only` to `Content-Security-Policy` in `next.config.ts` after verifying zero violations.
4. **Add E2E & MCP Tests**: Add Playwright smoke tests for critical UI flows and Vitest tests for `mcp-server/`.
