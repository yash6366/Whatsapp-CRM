# 14 — Security Audit

## Severity Classification
- **P0 (Critical)**: Immediate remote compromise, cross-tenant data breach, or secret exposure.
- **P1 (High)**: Privilege escalation, SSRF, auth bypass, or DoS/unbounded resource exhaustion.
- **P2 (Medium)**: Defense-in-depth gaps, information disclosure, missing validation causing 500s.
- **P3 (Low)**: Hardening improvements, CSP enforcement, minor hygiene.

**Note**: No P0 critical vulnerabilities were found. Encryption (AES-256-GCM), Meta HMAC verification, SSRF DNS-pinning (`pinnedFetch`), RLS on all 37 tables, and private storage buckets (`069`) are strongly implemented.

## Verified Findings

| Severity | Issue | Location | Impact & Remediation |
|---|---|---|---|
| **P1** | **Unbounded `recipients` array on `POST /api/whatsapp/broadcast`** | `src/app/api/whatsapp/broadcast/route.ts:99-108` | Unlike `/api/v1/broadcasts` (capped at 1000), an `agent+` user can submit an arbitrarily large `recipients` array in a single synchronous request, risking request timeout/memory exhaustion. **Fix**: Enforce `MAX_RECIPIENTS = 1000` and validate `recipient.phone` types. |
| **P1** | **Missing `admin` role check on `GET /api/whatsapp/config/verify-registration`** | `src/app/api/whatsapp/config/verify-registration/route.ts:35-45` | Any account member (including `viewer`) can trigger outbound Meta Graph API calls and read `last_registration_error`. **Fix**: Require `requireRole('admin')`. |
| **P1** | **Host header injection risk on invitation URLs when `NEXT_PUBLIC_SITE_URL` & `ALLOWED_INVITE_HOSTS` are unset** | `src/app/api/account/invitations/route.ts:97-138` | On bare deployments, an attacker with `admin` access or forged `Host`/`X-Forwarded-Host` could generate phishing invite URLs. **Fix**: Require `NEXT_PUBLIC_SITE_URL` or `ALLOWED_INVITE_HOSTS` in production. |
| **P2** | **Cross-tenant `create_deal` missing app-layer `account_id` validation** | `src/lib/automations/engine.ts:968-994` | `create_deal` inserts `pipeline_id`/`stage_id` from `step_config` without verifying account ownership (blocked at DB layer by `068` trigger `deals_enforce_pipeline_account`, but fails noisily). **Fix**: Validate `pipeline_id` and `stage_id` belong to `account_id` before insert. |
| **P2** | **`dangerouslySetInnerHTML` with `next-intl` strings** | `src/components/settings/whatsapp-config.tsx:687,846,996,1030-1032,1048-1049`, `src/components/contacts/import-modal.tsx:439-447` | Renders HTML from translation strings (line 687 interpolates `registered_at`). While inputs are currently safe, using `t.rich(...)` eliminates raw HTML injection surface. |
| **P2** | **Raw DB/internal `error.message` leaked in 16 internal API routes** | `src/app/api/{quick-replies,automations,flows,whatsapp/templates,account/leave,account/members,account/transfer-ownership}/**` | Exposes Postgres/PostgREST error details and constraint names to authenticated clients. **Fix**: Log server-side and return sanitized messages. |
| **P2** | **Missing UUID validation on 14 dynamic `[id]` routes & unguarded `request.json()` on 4 WhatsApp routes** | `src/app/api/{account,ai,automations,contacts,flows,whatsapp}/**` | Malformed UUIDs trigger Postgres `22P02` 500s; malformed JSON triggers unhandled `SyntaxError` 500s. **Fix**: Validate UUIDs (`400`/`404`) and wrap `request.json()`. |
| **P2** | **In-memory rate limiter & IP header trust** | `src/lib/rate-limit.ts:49-93,117-128` | Rate limits are per-process (bypassed across multiple instances); without `TRUSTED_CLIENT_IP_HEADER`, `x-forwarded-for` can be spoofed on bare deploys. |
| **P2** | **Webhook endpoints allow private `https://` URLs at registration** | `src/app/api/v1/webhooks/route.ts:61`, `src/lib/webhooks/endpoints.ts:60-81` | `checkWebhookUrl` only checks `https:` + no credentials; delivery is blocked at send time by `isDeliverableUrl`, but rejecting at registration gives immediate feedback. |
| **P3** | **CSP deployed as `Content-Security-Policy-Report-Only`** | `next.config.ts:39` | Violations are logged to browser console only, not blocked. |
| **P3** | **`touch_presence` RPC lacks `REVOKE FROM PUBLIC`** | `supabase/migrations/024_member_presence.sql:56` | Guarded by `auth.uid() IS NULL` inside function body, but should explicitly `REVOKE ALL FROM PUBLIC`. |
| **P3** | **Middleware webhook exemption uses `.includes('/webhook')`** | `src/middleware.ts:84` | Should match exact path `/api/whatsapp/webhook` instead of substring. |
