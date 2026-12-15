# 04 — System Architecture

## 1. Architectural Overview

`wacrm` is a **monolithic Next.js 16 App Router application** backed by **Supabase** (PostgreSQL 17 + Auth + Realtime + Storage) and integrated with **Meta WhatsApp Cloud API**, **BYO-key AI providers** (OpenAI, Anthropic, OpenAI-compatible), and **outbound customer webhooks**. An optional **stdio MCP server** (`wacrm-mcp`) sits outside the web app and communicates exclusively over `/api/v1/*`.

### High-Level System Architecture

```mermaid
flowchart TB
  subgraph Clients["Clients & External Actors"]
    Browser["Agent / Admin Browser\n(Next.js CSR + Supabase Realtime)"]
    ApiClient["External API Consumer\n(Bearer wacrm_live_*)"]
    McpClient["AI Assistant\n(Claude / Cursor via wacrm-mcp)"]
    Meta["Meta WhatsApp Cloud API\n(graph.facebook.com)"]
    Cron["External Cron Scheduler\n(x-cron-secret)"]
  end

  subgraph NextApp["Next.js 16 App (Node.js 22 Standalone)"]
    MW["src/middleware.ts\nSession Refresh + Route Guards"]
    Pages["App Router Pages\n(auth), (dashboard), join"]
    InternalAPI["Internal API Routes\n/api/account, /ai, /automations,\n/flows, /whatsapp, /media, /quick-replies"]
    PublicAPI["Public REST API\n/api/v1/*"]
    WebhookAPI["Meta Webhook\n/api/whatsapp/webhook"]
    CronAPI["Cron Endpoints\n/api/automations/cron\n/api/flows/cron"]
    Engines["Domain Engines (src/lib/*)\nWhatsApp, Flows, Automations,\nAI/RAG, Webhooks, Storage"]
  end

  subgraph Supabase["Supabase Platform"]
    Auth["Supabase Auth"]
    PG["PostgreSQL 17 + RLS + pgvector"]
    RT["Supabase Realtime (WSS)"]
    Storage["Private Storage Buckets\n(avatars, flow-media, chat-media)"]
  end

  subgraph External["External Targets"]
    LLM["OpenAI / Anthropic / Ollama"]
    CustHook["Customer Webhook URLs\n(DNS-pinned SSRF-safe Fetch)"]
  end

  Browser --> MW --> Pages
  Browser --> InternalAPI
  Browser <-->|Direct RLS Queries & WSS| PG
  Browser <-->|WSS| RT
  ApiClient --> PublicAPI
  McpClient -->|HTTPS Bearer| PublicAPI
  Meta -->|HMAC-SHA256 POST| WebhookAPI
  Cron --> CronAPI

  InternalAPI --> Engines
  PublicAPI --> Engines
  WebhookAPI -->|after()| Engines
  CronAPI --> Engines

  Engines -->|Service Role / User Client| PG
  Engines --> Storage
  Engines -->|HTTPS| Meta
  Engines -->|HTTPS| LLM
  Engines -->|pinnedFetch| CustHook
  MW --> Auth
```

## 2. Layer-by-Layer Architecture

### Frontend Architecture
- **Hybrid SSR/CSR**: Layouts (`src/app/layout.tsx`, `(dashboard)/layout.tsx`, `(auth)/layout.tsx`, `join/layout.tsx`) are Server Components; all 23 interactive pages (except root `/` redirect) are Client Components (`"use client"`).
- **Direct Supabase + API Split**: Pages read/write CRM entities (`contacts`, `conversations`, `messages`, `deals`, `pipelines`, `broadcasts`, `notifications`) directly via the browser Supabase singleton (`src/lib/supabase/client.ts`) protected by Postgres RLS, while privileged/external-secret operations (Meta sends, AI calls, WhatsApp config, flow graph saves, member management) go through Next.js Route Handlers.
- **Realtime**: 7 Supabase Realtime channels keep inbox threads, unread badges, notifications, team presence, and dashboard KPIs live.

### Backend & Service Layer Architecture
- **Route Handlers (`src/app/api/**`)**: 59 API routes + `/auth/callback`. No separate Express/Fastify server.
- **Domain Libraries (`src/lib/**`)**: Pure TypeScript modules organized by domain (`whatsapp`, `flows`, `automations`, `ai`, `webhooks`, `storage`, `contacts`, `api-keys`, `auth`).
- **Dual Supabase Client Pattern**:
  - `createClient()` (`src/lib/supabase/server.ts`): Cookie-bound SSR client respecting user RLS.
  - `supabaseAdmin()` (`src/lib/supabase/admin.ts` / service-role): Bypasses RLS for Meta webhooks, `/api/v1/*`, cron jobs, automation/flow engines, and storage signing. Tenant isolation is enforced explicitly in application code (`account_id` filters + helpers like `assertConversationInAccount`).

### Security, Middleware & Event-Driven Architecture
- **Middleware (`src/middleware.ts`)**: Refreshes Supabase JWT cookies, redirects authenticated users away from `/login|/signup|/forgot-password`, redirects unauthenticated users away from 10 dashboard prefixes, and blocks unauthenticated `/api/whatsapp/*` (except `/webhook`).
- **Async / Event-Driven**:
  - Inbound Meta webhooks return `200 { status: 'received' }` immediately and process messages, media mirroring, flows, automations, AI auto-reply, and outbound webhook fan-out inside Next.js `after()`.
  - Database triggers (`059`, `068`, `069`, `055`) maintain `conversations` response timestamps, `closed_at`, `notifications`, cross-tenant deal integrity, and storage proxy URL normalization.
- **Logging & Monitoring**: Structured `console.log`/`warn`/`error` to stdout/stderr; `GET /api/health` checks Supabase connectivity; `ai_usage_log` and `automation_logs` / `flow_run_events` persist domain audit trails. No external APM/Sentry SDK is wired.
