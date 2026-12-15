# 12 — Authentication & Authorization Audit

## 1. Authentication Mechanisms

### Human Users (Supabase Auth)
- **Registration & Login**: Client-side `supabase.auth.signUp` (`src/app/(auth)/signup/page.tsx:80`) and `signInWithPassword` (`src/app/(auth)/login/page.tsx:61`). On `auth.users` insert, Postgres trigger `handle_new_user()` (`017`) creates a personal `accounts` row and `profiles` row (`account_role = 'owner'`).
- **Email Links & Password Reset**: `/auth/callback` (`src/app/auth/callback/route.ts`) exchanges PKCE `code` or `token_hash`+`type`, validates `next` via `safeNextPath` (`src/lib/auth/callback.ts:41-57` — blocks `//`, `/\`, control chars), and issues a relative `303` redirect (`Cache-Control: no-store`).
- **Session Refresh**: `src/middleware.ts:26` runs `supabase.auth.getUser()` on every non-static request and propagates rotated cookies via `withRefreshedCookies()`.
- **Global Sign-Out**: Supported in Security settings (`sessions-card.tsx`).

### Machine & System Auth
- **Public API Keys (`/api/v1/*`, `/api/media/*`)**: `wacrm_live_*` bearer tokens, SHA-256 hashed in `api_keys.key_hash`, verified via `supabaseAdmin()` in `src/lib/auth/api-context.ts`, checked against `revoked_at` and `expires_at`.
- **Meta Webhooks (`/api/whatsapp/webhook`)**: `GET` uses SHA-256 + `timingSafeEqual` on `hub.verify_token`; `POST` uses HMAC-SHA256 (`X-Hub-Signature-256`) via `verifyMetaWebhookSignature()` + multi-app ownership check `isSignedByAccountApp()`.
- **Cron (`/api/automations/cron`, `/api/flows/cron`)**: `x-cron-secret` header compared with `timingSafeEqual` against `AUTOMATION_CRON_SECRET` (returns `503` if unset).

## 2. Role-Based Access Control (RBAC)

Four hierarchical roles (`account_role_enum`): `viewer < agent < admin < owner`.
- **Database RLS**: Every one of the 37 `public` tables has RLS enabled, gated by `is_account_member(account_id, min_role)`.
- **Database Privilege Hardening**:
  - `profiles`: `enforce_profile_privilege_columns` (`055`) blocks client inserts and `account_id`/`account_role` edits.
  - `accounts`: `enforce_account_identity_columns` (`047`) blocks client edits to `owner_user_id`.
  - `messages`: `066` revokes `UPDATE`/`DELETE` from `authenticated` and restricts `INSERT` to `sender_type = 'agent' AND sender_id = auth.uid()`.
  - `whatsapp_config`: `067` revokes `INSERT` and restricts `UPDATE` to `mirror_inbound_media` only.
  - `notifications`: `027`/`064` restricts `UPDATE` to `read_at` only.
  - `deals`: `068` enforces same-account `pipeline_id`/`stage_id` via trigger.

## 3. Authorization & Security Gaps Found

1. **Missing `admin` check on `GET /api/whatsapp/config/verify-registration`** (`src/app/api/whatsapp/config/verify-registration/route.ts:35-45`): Any authenticated member (including `viewer`) can trigger outbound Meta Graph API calls and read `last_registration_error`, whereas `POST/DELETE /api/whatsapp/config` require `admin`.
2. **Middleware substring check for webhook exemption** (`src/middleware.ts:84`): `!pathname.includes('/webhook')` is a substring match rather than an exact check for `/api/whatsapp/webhook`.
3. **Host header trust in invitation URLs** (`src/app/api/account/invitations/route.ts:97-138`): When `NEXT_PUBLIC_SITE_URL` and `ALLOWED_INVITE_HOSTS` are both unset, `getBaseUrl()` trusts `Host` / `X-Forwarded-Host` verbatim.
4. **Cross-tenant `create_deal` in Automations** (`src/lib/automations/engine.ts:968-994`): App code does not verify `pipeline_id`/`stage_id` belong to `automation.account_id` (caught at DB layer by migration `068` trigger).
5. **`touch_presence` RPC missing `REVOKE FROM PUBLIC`** (`supabase/migrations/024_member_presence.sql:56`): Guarded by `auth.uid() IS NULL` inside the function, but inconsistent with `044`/`061`.
