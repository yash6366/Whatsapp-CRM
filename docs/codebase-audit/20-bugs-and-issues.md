# 20 — Bugs and Issues

| # | Severity | Area | Verified Bug / Issue & Exact Location |
|---|---|---|---|
| 1 | **P1** | Broadcasts | `POST /api/whatsapp/broadcast` (`src/app/api/whatsapp/broadcast/route.ts:99-108`) has **no cap** on `recipients.length` and no type-check on `recipient.phone` in `newRecipients`. |
| 2 | **P1** | WhatsApp Authz | `GET /api/whatsapp/config/verify-registration` (`src/app/api/whatsapp/config/verify-registration/route.ts:35-45`) lacks `requireRole('admin')`, allowing `viewer`s to trigger Meta API calls. |
| 3 | **P1** | Invitations | `getBaseUrl()` (`src/app/api/account/invitations/route.ts:97-138`) trusts `Host`/`X-Forwarded-Host` if `NEXT_PUBLIC_SITE_URL` & `ALLOWED_INVITE_HOSTS` are unset. |
| 4 | **P2** | MCP Client | `mcp-server/src/client.ts:80-87,102` swallows JSON parse errors when `res.ok` is `true`, causing `TypeError` on `envelope.data` for non-JSON 2xx responses (e.g. proxy HTML). |
| 5 | **P2** | MCP Tools | `mcp-server/src/tools/write.ts:19-22,45` rejects relative `/api/media/...` URLs via `z.string().url()`, omits `name`, and restricts `template.params` to `string[]` (diverging from `POST /api/v1/messages`). |
| 6 | **P2** | Encryption | `send-message.ts:276`, `broadcast-core.ts:129`, `broadcast-resume.ts:261` do not wrap `decrypt(config.access_token)` in `try/catch`, surfacing key mismatches as unhandled 500s. |
| 7 | **P2** | Broadcast Resume | `planBroadcastResume` (`src/lib/whatsapp/broadcast-resume.ts:196-198`) rejects contacts without an E.164 phone, ignoring BSUID (`wa_user_id`) contacts. |
| 8 | **P2** | Automations | `create_deal` (`src/lib/automations/engine.ts:968-994`) does not validate `pipeline_id`/`stage_id` against `account_id` in app code (caught at DB layer by `068`). |
| 9 | **P2** | Flows API | `PUT /api/flows/[id]` (`src/app/api/flows/[id]/route.ts:151-162`) calls `body.nodes.map(...)` without checking `Array.isArray(body.nodes)`. |
| 10 | **P2** | API Validation | 14 dynamic `[id]` routes lack UUID validation (causing 500 `22P02`); 4 WhatsApp routes call `request.json()` without `try/catch`; 16 routes leak raw `error.message`. |
| 11 | **P2** | Meta API | Multiple functions in `src/lib/whatsapp/meta-api.ts` (`postToMessagesEndpoint`, `submitMessageTemplate`, `getMediaUrl`, etc.) lack `AbortSignal.timeout`. |
| 12 | **P2** | Frontend Header | `src/components/layout/header.tsx:21-38` omits `/flows` and `/agents` from `pageTitles`, displaying `"Dashboard"` on those pages. |
| 13 | **P2** | Frontend Errors | `src/app/(dashboard)/pipelines/page.tsx:93-98,105-110,141` and `contacts/page.tsx:215-218` silently ignore Supabase query errors. |
| 14 | **P3** | Frontend UX | `flows/page.tsx:182`, `custom-fields-manager.tsx:155`, `flow-editor-state.tsx:432`, `quick-replies-manager.tsx:117` use blocking `window.confirm()` instead of `AlertDialog`. |
| 15 | **P3** | Database | `deals.conversation_id` (`NO ACTION`) blocks deleting conversations with deals; `048` `NOT VALID` constraint unvalidated; 9 FK columns unindexed. |
