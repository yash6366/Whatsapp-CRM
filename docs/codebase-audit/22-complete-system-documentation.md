# 22 — Complete System Documentation

This document serves as the master index and architectural summary for `wacrm` (`v0.8.0`).

## 1. System Summary

`wacrm` is a multi-tenant, self-hostable WhatsApp Business CRM built on **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Supabase (PostgreSQL 17, Auth, Realtime, Storage, pgvector)**. Every workspace is tenant-isolated under an `accounts` row with 4-tier RBAC (`owner > admin > agent > viewer`), Postgres Row-Level Security on all **37 tables**, AES-256-GCM encryption for stored secrets (`whatsapp_config`, `ai_configs`, `webhook_endpoints`), HMAC-SHA256 verification on Meta webhooks, and DNS-pinned SSRF protection (`pinnedFetch`) for outbound webhooks and AI endpoints.

## 2. Audit Index

| # | Report | Scope |
|---|---|---|
| 01 | [01-project-overview.md](./01-project-overview.md) | Identity, stack summary, entry points, env vars, scripts |
| 02 | [02-complete-folder-structure.md](./02-complete-folder-structure.md) | Full repo tree (716 files), module responsibilities, unused/duplicated files |
| 03 | [03-technology-stack.md](./03-technology-stack.md) | Runtime, frontend, backend, database, MCP, CI tooling |
| 04 | [04-system-architecture.md](./04-system-architecture.md) | High-level Mermaid architecture, SSR/CSR split, dual Supabase clients |
| 05 | [05-frontend-architecture.md](./05-frontend-architecture.md) | 23 pages, 13 component folders, 10 hooks, i18n, UI issues |
| 06 | [06-backend-architecture.md](./06-backend-architecture.md) | Middleware, 60 route handlers, domain engines, architectural gaps |
| 07 | [07-database-architecture.md](./07-database-architecture.md) | 37 tables, 68 migrations, RPCs, triggers, 3 private buckets, schema drift |
| 08 | [08-database-er-diagram.md](./08-database-er-diagram.md) | Complete Mermaid ER diagram |
| 09 | [09-api-inventory.md](./09-api-inventory.md) | Complete inventory of all 60 `route.ts` endpoints |
| 10 | [10-module-analysis.md](./10-module-analysis.md) | 12-module status matrix & internal dependencies |
| 11 | [11-application-workflows.md](./11-application-workflows.md) | Startup, inbound webhook, outbound send, and `/api/v1` sequence diagrams |
| 12 | [12-authentication-authorization-audit.md](./12-authentication-authorization-audit.md) | Supabase Auth, API keys, Meta HMAC, RBAC, RLS, authz gaps |
| 13 | [13-third-party-integrations.md](./13-third-party-integrations.md) | Meta Cloud API, Supabase, OpenAI, Anthropic, Ollama, Webhooks, MCP |
| 14 | [14-security-audit.md](./14-security-audit.md) | P0–P3 findings with file paths, line numbers, and remediations |
| 15 | [15-testing-code-quality.md](./15-testing-code-quality.md) | 181 Vitest files, 4 CI SQL suites, local check status, code quality |
| 16 | [16-deployment-devops-audit.md](./16-deployment-devops-audit.md) | Hostinger, Docker, GitHub Actions CI, operational gaps |
| 17 | [17-performance-scalability.md](./17-performance-scalability.md) | Rate limiting, broadcast concurrency, missing indexes, bundle splitting |
| 18 | [18-dependency-analysis.md](./18-dependency-analysis.md) | Root & MCP dependencies, overrides, TS version split |
| 19 | [19-technical-debt.md](./19-technical-debt.md) | API inconsistency, TS drift, duplicated logic, dead code |
| 20 | [20-bugs-and-issues.md](./20-bugs-and-issues.md) | Consolidated P1–P3 bug & issue register |
| 21 | [21-recommendations-roadmap.md](./21-recommendations-roadmap.md) | Phased remediation roadmap |

## 3. Assessment Summary

- **Safe to Extend**: Public REST API (`/api/v1/*`), Database RLS & CI verification (`supabase/ci/*`), AI Knowledge Base & Providers (`src/lib/ai/*`), Flows state machine (`src/lib/flows/*`), Outbound Webhooks (`src/lib/webhooks/*`), i18n (`messages/*.json`).
- **Refactor Before Extending**: Internal `/api/*` route handlers (standardize validation, UUID checks, JSON parsing, error envelopes), `src/types/index.ts` (sync with DB schema), `POST /api/whatsapp/broadcast` (align with `/api/v1/broadcasts` cap & async pattern), `src/lib/rate-limit.ts` (move to shared store if scaling horizontally).
