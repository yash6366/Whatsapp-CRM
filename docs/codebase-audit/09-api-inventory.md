# 09 — API Inventory

Total route handler files: **60** (`59` in `src/app/api/`, `1` in `src/app/auth/`).

## 1. Auth & Invitations

| Method | Path | Handler | Auth / Role | Rate Limit | Response |
|---|---|---|---|---|---|
| `GET` | `/auth/callback` | `src/app/auth/callback/route.ts` | Public (`code` or `token_hash`) | None | `303` relative redirect |
| `GET` | `/api/invitations/[token]/peek` | `src/app/api/invitations/[token]/peek/route.ts` | Public | `30/min` IP | `{ ok, ... }` |
| `POST` | `/api/invitations/[token]/redeem` | `src/app/api/invitations/[token]/redeem/route.ts` | Session | `10/min` IP | `{ ok, accountId }` |

## 2. Account & Team (`/api/account/*`)

| Method | Path | Handler | Auth / Role | Rate Limit | Notes |
|---|---|---|---|---|---|
| `GET` | `/api/account` | `src/app/api/account/route.ts` | Session (`viewer+`) | None | `{ account, role }` |
| `PATCH` | `/api/account` | `src/app/api/account/route.ts` | Session (`admin+`) | `30/min` user | Updates account name |
| `GET` | `/api/account/members` | `src/app/api/account/members/route.ts` | Session (`viewer+`) | None | Emails only if `admin+` |
| `PATCH`, `DELETE` | `/api/account/members/[userId]` | `src/app/api/account/members/[userId]/route.ts` | Session (`admin+`) | `30/min` user | Missing UUID check on `userId` |
| `POST` | `/api/account/leave` | `src/app/api/account/leave/route.ts` | Session (non-owner) | `30/min` user | Calls `leave_account` RPC |
| `POST` | `/api/account/transfer-ownership` | `src/app/api/account/transfer-ownership/route.ts` | Session (`owner`) | `30/min` user | Validates `looksLikeUuid` |
| `GET`, `POST` | `/api/account/invitations` | `src/app/api/account/invitations/route.ts` | Session (`admin+`) | `30/min` (`POST`) | `getBaseUrl()` uses `Host` if `NEXT_PUBLIC_SITE_URL` unset |
| `DELETE` | `/api/account/invitations/[id]` | `src/app/api/account/invitations/[id]/route.ts` | Session (`admin+`) | `30/min` user | Missing UUID check on `id` |
| `GET`, `POST` | `/api/account/api-keys` | `src/app/api/account/api-keys/route.ts` | `viewer+` / `admin+` | `30/min` (`POST`) | Returns `plaintext` once on `POST` |
| `DELETE` | `/api/account/api-keys/[id]` | `src/app/api/account/api-keys/[id]/route.ts` | Session (`admin+`) | `30/min` user | Missing UUID check on `id` |

## 3. AI Assistant & Knowledge Base (`/api/ai/*`)

| Method | Path | Handler | Auth / Role | Rate Limit | Notes |
|---|---|---|---|---|---|
| `GET`, `POST`, `DELETE` | `/api/ai/config` | `src/app/api/ai/config/route.ts` | `viewer+` / `admin+` | `30/min` (`POST`) | Strips keys on `GET`; tests key on `POST` |
| `POST` | `/api/ai/test` | `src/app/api/ai/test/route.ts` | Session (`admin+`) | `30/min` user | Tests provider connectivity |
| `POST` | `/api/ai/draft` | `src/app/api/ai/draft/route.ts` | Session (`agent+`) | `20/min` user, `60/min` acct | Logs usage in `after()` |
| `POST` | `/api/ai/playground` | `src/app/api/ai/playground/route.ts` | Session (`agent+`) | `20/min` user | Dry-run chat against KB |
| `POST` | `/api/ai/autoreply/[conversationId]` | `src/app/api/ai/autoreply/[conversationId]/route.ts` | Session (`agent+`) | `60/min` user | Missing UUID check |
| `GET` | `/api/ai/usage` | `src/app/api/ai/usage/route.ts` | Session (`admin+`) | None | Token analytics (`days` 1..90) |
| `GET`, `POST` | `/api/ai/knowledge` | `src/app/api/ai/knowledge/route.ts` | `viewer+` / `admin+` | `30/min` (`POST`) | Ingests + chunks + embeds |
| `GET`, `PATCH`, `DELETE` | `/api/ai/knowledge/[id]` | `src/app/api/ai/knowledge/[id]/route.ts` | `viewer+` / `admin+` | `30/min` (`PATCH`) | Missing UUID check |
| `POST` | `/api/ai/knowledge/reindex` | `src/app/api/ai/knowledge/reindex/route.ts` | Session (`admin+`) | `30/min` user | Re-embeds all docs |

## 4. Automations, Flows, Contacts, Quick Replies, Media, Health

| Method | Path | Handler | Auth / Role | Rate Limit | Notes |
|---|---|---|---|---|---|
| `GET`, `POST` | `/api/automations` | `src/app/api/automations/route.ts` | `viewer+` / `agent+` | None | Leaks `error.message` on 500 |
| `GET`, `PATCH`, `DELETE` | `/api/automations/[id]` | `src/app/api/automations/[id]/route.ts` | `viewer+` / `agent+` | None | Missing UUID check; draft `PATCH` untyped |
| `POST` | `/api/automations/[id]/duplicate` | `src/app/api/automations/[id]/duplicate/route.ts` | Session (`agent+`) | None | Missing UUID check |
| `POST` | `/api/automations/engine` | `src/app/api/automations/engine/route.ts` | Session (`agent+`) | `30/min` user | No enum check on `trigger_type` |
| `GET` | `/api/automations/cron` | `src/app/api/automations/cron/route.ts` | `x-cron-secret` | None | Drains pending waits + stalled runs |
| `GET`, `POST` | `/api/flows` | `src/app/api/flows/route.ts` | `viewer+` / `agent+` | None | Redundant `getUser()` in `POST` |
| `GET` | `/api/flows/templates` | `src/app/api/flows/templates/route.ts` | Session | None | Static template list |
| `GET`, `PUT`, `DELETE` | `/api/flows/[id]` | `src/app/api/flows/[id]/route.ts` | `viewer+` / `agent+` + owner | None | Missing UUID check & `Array.isArray(nodes)` |
| `POST` | `/api/flows/[id]/activate` | `src/app/api/flows/[id]/activate/route.ts` | `agent+` + owner | None | Missing UUID check |
| `GET` | `/api/flows/[id]/runs` | `src/app/api/flows/[id]/runs/route.ts` | Session + owner | None | Missing UUID check |
| `GET` | `/api/flows/cron` | `src/app/api/flows/cron/route.ts` | `x-cron-secret` | None | Sweeps timed-out `flow_runs` |
| `POST`, `DELETE` | `/api/contacts/[id]/tags` | `src/app/api/contacts/[id]/tags/route.ts` | Session (`agent+`) | None | Missing UUID check |
| `GET`, `POST` | `/api/quick-replies` | `src/app/api/quick-replies/route.ts` | `viewer+` / `agent+` | None | Leaks `error.message` |
| `PATCH`, `DELETE` | `/api/quick-replies/[id]` | `src/app/api/quick-replies/[id]/route.ts` | Session (`agent+`) | None | Validates `isUuid(id)` |
| `GET` | `/api/media/[bucket]/[...path]` | `src/app/api/media/[bucket]/[...path]/route.ts` | Session OR `messages:read` | `120/min` (key) | `302` signed URL redirect |
| `GET` | `/api/health` | `src/app/api/health/route.ts` | Public | None | `200` / `503` DB probe |

## 5. WhatsApp (`/api/whatsapp/*`)

| Method | Path | Handler | Auth / Role | Rate Limit | Notes |
|---|---|---|---|---|---|
| `GET`, `POST`, `DELETE` | `/api/whatsapp/config` | `src/app/api/whatsapp/config/route.ts` | Session / `admin+` | `30/min` (`POST`) | Unguarded `request.json()` |
| `GET` | `/api/whatsapp/config/verify-registration` | `src/app/api/whatsapp/config/verify-registration/route.ts` | Session (any role) | `30/min` user | **Missing `admin` check** |
| `GET` | `/api/whatsapp/health` | `src/app/api/whatsapp/health/route.ts` | Session (`viewer+`) | `30/min` user | Cached `private, max-age=300` |
| `GET` | `/api/whatsapp/media/[mediaId]` | `src/app/api/whatsapp/media/[mediaId]/route.ts` | Session (any member) | `240/min` user | Streams binary from Meta |
| `POST` | `/api/whatsapp/send` | `src/app/api/whatsapp/send/route.ts` | Session (`agent+`) | `60/min` user | Unguarded `request.json()`, no UUID check |
| `POST` | `/api/whatsapp/react` | `src/app/api/whatsapp/react/route.ts` | Session (`agent+`) | `120/min` user | Unguarded `request.json()`, no UUID check |
| `POST` | `/api/whatsapp/broadcast` | `src/app/api/whatsapp/broadcast/route.ts` | Session (`agent+`) | `60/min` user | Unguarded `request.json()`, **no recipient cap** |
| `POST` | `/api/whatsapp/broadcast/[id]/resume` | `src/app/api/whatsapp/broadcast/[id]/resume/route.ts` | Session (`agent+`) | `60/min` user | `after()` fan-out; no UUID check |
| `POST` | `/api/whatsapp/templates/submit` | `src/app/api/whatsapp/templates/submit/route.ts` | Session (`admin+`) | `30/min` user | Resumable upload + Meta submit |
| `POST` | `/api/whatsapp/templates/sync` | `src/app/api/whatsapp/templates/sync/route.ts` | Session (`admin+`) | `30/min` user | Paginated Meta sync (`PAGE_CAP=20`) |
| `PATCH`, `DELETE` | `/api/whatsapp/templates/[id]` | `src/app/api/whatsapp/templates/[id]/route.ts` | Session (`admin+`) | `30/min` user | Validates `UUID_RE` |
| `GET`, `POST` | `/api/whatsapp/webhook` | `src/app/api/whatsapp/webhook/route.ts` | Verify token / HMAC-SHA256 | None (4 MiB cap) | `after()` async processing |

## 6. Public REST API (`/api/v1/*`)

All `/api/v1/*` routes use `requireApiKey` (Bearer `wacrm_live_*`, `120/min` per key) and uniform `{ data, meta? }` / `{ error: { code, message } }` envelopes.

| Method | Path | Scope | Notes |
|---|---|---|---|
| `GET` | `/api/v1/me` | None (valid key) | Returns `{ account, key }` |
| `GET`, `POST` | `/api/v1/contacts` | `contacts:read` / `contacts:write` | Keyset cursor pagination; E.164 `+` phone dedupe |
| `GET`, `PATCH` | `/api/v1/contacts/[id]` | `contacts:read` / `contacts:write` | Account-scoped |
| `GET` | `/api/v1/conversations` | `conversations:read` | Keyset pagination, `status`, `contact_id` filter |
| `GET` | `/api/v1/conversations/[id]` | `conversations:read` | `isUuid(id)` |
| `GET` | `/api/v1/conversations/[id]/messages` | `messages:read` | Keyset pagination |
| `POST` | `/api/v1/messages` | `messages:send` | Resolves contact/conversation, sends via Meta, dispatches `conversation.created` |
| `POST` | `/api/v1/broadcasts` | `broadcasts:send` | Max 1000 recipients; `202` + `after()` delivery |
| `GET` | `/api/v1/broadcasts/[id]` | `broadcasts:send` | `isUuid(id)` |
| `GET`, `POST` | `/api/v1/webhooks` | `webhooks:manage` | Returns `secret` once on `POST` |
| `GET`, `PATCH`, `DELETE` | `/api/v1/webhooks/[id]` | `webhooks:manage` | `isUuid(id)` |
