# 15 — Testing & Code Quality

## 1. Test Infrastructure & Coverage Inventory

- **Test Runner**: Vitest `^5.1.2` (`vitest.config.ts`), `environment: "node"`, `clearMocks: true`, dummy `ENCRYPTION_KEY` & `META_APP_SECRET` matching CI.
- **Unit Test Files**: **181** `*.test.ts` / `*.test.tsx` files across `src/`.
  - Covers: `src/middleware.test.ts`, `src/next-config.test.ts`, `src/i18n/*.test.ts(x)` (key parity, ICU safety, contextual translations), `src/lib/whatsapp/*.test.ts` (encryption, rotation, signature, meta-api, broadcasts, templates, status sync, phone utils), `src/lib/ai/*.test.ts`, `src/lib/automations/*.test.ts`, `src/lib/flows/*.test.ts`, `src/lib/webhooks/*.test.ts` (SSRF, pinnedFetch, HMAC), `src/lib/storage/*.test.ts`, `src/app/api/**/*.test.ts`.
- **Database CI Tests (`supabase/ci/*.sql`)**:
  - `verify-schema.sql`, `new-project-grants-before.sql`, `new-project-grants-after.sql`, `tenant-write-checks.sql` — executed against a fresh Postgres 17 container in `.github/workflows/migrations.yml`.
- **Missing Test Categories**:
  - No E2E browser tests (Playwright/Cypress) for UI workflows (Inbox, Kanban drag-and-drop, `@xyflow/react` Flow Builder, Broadcast wizard).
  - No unit/integration tests inside `mcp-server/` (`mcp-server/package.json` only has `typecheck`, no `test` script).

## 2. Safe Static Checks Execution Results (This Audit)

In this analysis-only audit (`node_modules` is **not** installed locally: `Test-Path node_modules` = `False`), running `npm run typecheck`, `npm run lint`, and `npm test` exited with code `1` because `tsc`, `eslint`, and `vitest` binaries are not present without `npm install`.

**CI Status**: `.github/workflows/ci.yml` runs `npm run lint`, `npm run typecheck`, `mcp-server` `typecheck`, `npm test`, and `npm run build` on every PR and push to `main`.

## 3. Code Quality Observations

- **Strengths**: Strict TypeScript (`strict: true`), extensive unit test colocation, clear security comments explaining *why* invariants exist, and CI-enforced SQL schema/RLS verification.
- **Weaknesses**: Variable shadowing (`automations/page.tsx:187`), inconsistent error handling across internal API routes vs `/api/v1/*`, duplicated `ROLE_CHIP`/`ROLE_META` and `tag_added` chain logic, and `window.confirm` in 4 UI files instead of `AlertDialog`.
