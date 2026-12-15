# 01 — Project Overview

## 1. Identity & Purpose

- **Project Name**: `wacrm` (`package.json:2`, v`0.8.0`)
- **Purpose**: Free, MIT-licensed, self-hostable CRM template built on the official **WhatsApp Business Cloud API** (Meta Graph API). Provides a multi-agent shared inbox, contact management with tags and custom fields, Kanban sales pipelines/deals, template broadcasts, no-code rule automations, stateful conversational chatbot flows, BYO-key AI reply assistant (drafting, auto-reply, and RAG knowledge base), team accounts with RBAC, a scoped public REST API (`/api/v1`), outbound signed webhooks, and an MCP server (`mcp-server/`, `wacrm-mcp` v`0.1.1`).
- **Application Type**: Full-stack multi-tenant web application (SSR + CSR Next.js App Router) with a companion stdio MCP server.
- **Business Domain**: Customer Relationship Management (CRM) & Omnichannel Messaging (WhatsApp Business).

## 2. Core Stack Summary

| Layer | Technologies |
|---|---|
| **Framework** | Next.js `16.4.6` (App Router, Turbopack, `output: "standalone"`), React `19.2.4` |
| **Language** | TypeScript `^6` (app), TypeScript `^5.7.0` (`mcp-server`), Node.js `>=22.12.0` |
| **Frontend** | Tailwind CSS v4 (`@tailwindcss/postcss`), shadcn/ui (`base-nova` style), `@base-ui/react`, `lucide-react`, `@xyflow/react` + `@dagrejs/dagre`, `@dnd-kit/*`, `recharts`, `sonner`, `next-intl`, `opus-recorder` |
| **Backend** | Next.js Route Handlers (`src/app/api/**`), `src/middleware.ts`, `undici` (DNS-pinned fetch) |
| **Database & Storage** | Supabase PostgreSQL 17 (`pgvector` + `uuid-ossp`), Supabase Auth, Supabase Realtime, Supabase Storage (3 private buckets) |
| **DB Access** | `@supabase/supabase-js` `^2.120.0`, `@supabase/ssr` `^0.12.7` (no Prisma/Drizzle ORM; direct PostgREST + RPCs) |
| **Authentication** | Supabase Auth (Email/Password, PKCE & `token_hash` email links via `/auth/callback`), SHA-256 Bearer API Keys (`wacrm_live_*`) for `/api/v1/*`, HMAC-SHA256 (`X-Hub-Signature-256`) for Meta webhooks, `x-cron-secret` for cron endpoints |
| **Third-Party Integrations** | Meta WhatsApp Cloud API (`graph.facebook.com`, default `v21.0`), OpenAI, Anthropic, OpenAI-compatible endpoints (Ollama/vLLM), Outbound Webhooks (`X-Wacrm-Signature`) |
| **Deployment** | Managed Node.js (Hostinger), Docker (`Dockerfile` + `docker-compose.yml` on `node:22-alpine`), GitHub Actions CI (`ci.yml`, `migrations.yml`) |
| **Build & Testing** | `npm` (`10.9.9`), Vitest `^5.1.2`, ESLint `^9` (`eslint-config-next`), Prettier `^3.10.2` |

## 3. Entry Points & Configuration Files

### Application Entry Points
- **Root Layout & Home**: `src/app/layout.tsx` (root HTML/theme/i18n shell), `src/app/page.tsx` (redirects `/` -> `/dashboard`).
- **Middleware**: `src/middleware.ts` (session refresh, auth route redirects, dashboard route protection, `/api/whatsapp/*` 401 guard).
- **Dashboard Shell**: `src/app/(dashboard)/layout.tsx` -> `src/app/(dashboard)/dashboard-shell.tsx` (client auth gate, sidebar, header, presence heartbeat, browser notifications).
- **Auth Callback**: `src/app/auth/callback/route.ts` (PKCE `code` / `token_hash` verification).
- **Webhook Entry Point**: `src/app/api/whatsapp/webhook/route.ts` (`GET` challenge verification, `POST` HMAC-verified inbound messages/statuses/template updates).
- **Cron Entry Points**: `src/app/api/automations/cron/route.ts`, `src/app/api/flows/cron/route.ts` (external scheduler targets).
- **MCP Server Entry Point**: `mcp-server/src/index.ts` (`StdioServerTransport` wrapping `/api/v1`).

### Key Configuration Files
- `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `eslint.config.mjs`, `components.json`, `postcss.config.mjs`, `.prettierrc`, `.env.example`
- `supabase/config.toml` (local Postgres 17 CI config)
- `Dockerfile`, `docker-compose.yml`, `.dockerignore`
- `.github/workflows/ci.yml`, `.github/workflows/migrations.yml`, `.github/dependabot.yml`
- `mcp-server/package.json`, `mcp-server/tsconfig.json`, `mcp-server/server.json`, `mcp-server/glama.json`

### Environment Variables (`.env.example`)
- **Required**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ENCRYPTION_KEY` (64 hex chars, key ID 1), `META_APP_SECRET` (supports comma-separated multi-app list).
- **Recommended**: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_APP_LOCALE` (`en` | `ko` | `pt` | `es`, build-time inlined).
- **Optional**: `ENCRYPTION_KEYS` (`<id>:<64-hex>` rotation keyring), `ALLOWED_INVITE_HOSTS`, `AUTOMATION_CRON_SECRET`, `META_APP_ID`, `META_API_VERSION` (default `v21.0`), `WHATSAPP_TEMPLATES_DRY_RUN`, `AI_REQUEST_TIMEOUT_MS` (default `30000`), `AI_CONTEXT_MESSAGE_LIMIT` (default `20`), `AI_PROVIDER_ALLOWED_PRIVATE_HOSTS`, `TRUSTED_CLIENT_IP_HEADER` (documented in `docs/docker.md` and `src/lib/rate-limit.ts`).

### Scripts & Background Workers
- **CLI Scripts**: `scripts/require-node.mjs` (Node `>=22.12` guard), `scripts/reencrypt-secrets.mts` (`npm run secrets:reencrypt` for AES-256-GCM key rotation).
- **Background Processing**: Next.js `after()` callbacks on `POST /api/whatsapp/webhook`, `POST /api/v1/messages`, `POST /api/v1/broadcasts`, `POST /api/whatsapp/broadcast/[id]/resume`, and `POST /api/ai/draft`, plus external cron endpoints `/api/automations/cron` and `/api/flows/cron`. There is no persistent queue worker (Redis/BullMQ).
