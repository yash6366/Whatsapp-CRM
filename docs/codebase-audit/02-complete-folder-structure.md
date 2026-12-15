# 02 — Complete Folder and File Structure

## 1. Repository Inventory Summary

- **Total non-ignored files**: **716** (excluding `node_modules/`, `.next/`, `.git/`)
- **Source files under `src/`**: **559** (`119` in `src/app`, `129` in `src/components`, `10` in `src/hooks`, `6` in `src/i18n`, `305` in `src/lib`, `2` in `src/types`, plus `src/middleware.ts`, `src/middleware.test.ts`, `src/next-config.test.ts` — note `src/app` + `src/components` + ... includes `181` `*.test.ts(x)` files)
- **Pages (`page.tsx`)**: **23**
- **Route Handlers (`route.ts`)**: **60** (`59` in `src/app/api/`, `1` in `src/app/auth/`)
- **Supabase Migrations**: **68** SQL files (`001`–`070`, skipping `050` and `056`) + `4` CI SQL scripts
- **MCP Server**: `15` files (`8` TypeScript source files under `mcp-server/src/`)

## 2. Top-Level Tree

```text
wacrm/
├── .github/                  # CI/migration workflows, Dependabot, security policy, issue/PR templates
│   ├── assets/               # hostinger-deploy.png
│   ├── ISSUE_TEMPLATE/       # bug_report.yml, feature_request.yml, config.yml
│   └── workflows/            # ci.yml, migrations.yml
├── docs/                     # Self-host & feature docs (7 md files) + codebase-audit/
├── mcp-server/               # Standalone stdio MCP server package (wacrm-mcp)
│   └── src/
│       └── tools/            # index.ts, shared.ts, read.ts, write.ts, broadcast.ts
├── messages/                 # next-intl locale catalogues: en.json, es.json, ko.json, pt.json
├── public/                   # Static assets (SVGs + public/opus/encoderWorker.min.js)
├── scripts/                  # require-node.mjs, reencrypt-secrets.mts
├── src/
│   ├── app/
│   │   ├── (auth)/           # login, signup, forgot-password, reset-password + layout
│   │   ├── (dashboard)/      # 17 dashboard pages + dashboard-shell.tsx + layout
│   │   ├── api/              # 59 API route handlers across 10 namespaces
│   │   ├── auth/callback/    # PKCE & token_hash email link callback
│   │   └── join/[token]/     # Team invitation landing & redemption page
│   ├── components/           # 13 domain/UI component folders + themed-toaster.tsx
│   ├── hooks/                # 10 React hooks & context providers
│   ├── i18n/                 # next-intl request config, date-locale, parity tests
│   ├── lib/                  # 22 domain/utility library folders + root helpers
│   ├── types/                # index.ts (domain types), opus-recorder.d.ts
│   ├── middleware.ts         # Session refresh, auth redirects, /api/whatsapp guard
│   ├── middleware.test.ts
│   └── next-config.test.ts
├── supabase/
│   ├── ci/                   # 4 SQL verification scripts run by migrations.yml
│   ├── migrations/           # 68 incremental SQL migrations (001–070)
│   └── config.toml           # Local Postgres 17 config for CI
├── Dockerfile                # Multi-stage standalone Node 22 Alpine image
├── docker-compose.yml        # Container orchestration with /api/health check
├── next.config.ts            # Security headers, cache-control, next-intl, standalone output
├── package.json              # App manifest, scripts, dependencies, overrides
├── tsconfig.json             # Strict TS config (excludes mcp-server)
└── vitest.config.ts          # Node test environment with dummy encryption/webhook secrets
```

## 3. Folder Responsibilities, Dependencies & Status

| Path | Contains & Responsibilities | Dependencies / Consumers | Status |
|---|---|---|---|
| `src/app/(auth)/` | `login`, `signup`, `forgot-password`, `reset-password` client pages + `layout.tsx` (`noindex`) | `src/lib/supabase/client.ts`, `next-intl` | Active |
| `src/app/(dashboard)/` | `dashboard-shell.tsx` + 17 pages (`dashboard`, `inbox`, `contacts`, `pipelines`, `broadcasts/*`, `automations/*`, `flows/*`, `agents`, `notifications`, `settings`) | `use-auth`, `use-can`, `use-realtime`, domain `components/` | Active |
| `src/app/join/[token]/` | Public+authed invite redemption UI (`peek` + `redeem` APIs) | `/api/invitations/[token]/*`, `Dialog` | Active |
| `src/app/api/account/` | Account profile, members, roles, leave, ownership transfer, invitations, API keys | `requireRole`, `getCurrentAccount`, RPCs | Active |
| `src/app/api/ai/` | AI config, test, playground, draft, autoreply toggle, usage stats, knowledge CRUD + reindex | `src/lib/ai/*`, `ai_configs`, `ai_knowledge_*`, `ai_usage_log` | Active |
| `src/app/api/automations/` | Automation CRUD, duplicate, manual engine trigger, cron runner | `src/lib/automations/engine.ts` | Active |
| `src/app/api/flows/` | Flow CRUD, templates, activate, runs, cron timeout sweeper | `src/lib/flows/engine.ts`, `replace_flow_graph` RPC | Active |
| `src/app/api/contacts/[id]/tags/` | Add/remove tag on contact + `tag_added` automation dispatch | `src/lib/contacts/tag-events.ts`, `tag-write.ts` | Active |
| `src/app/api/quick-replies/` | Quick replies CRUD (`text` and `interactive`) | `src/lib/quick-replies/patch.ts`, `interactive.ts` | Active |
| `src/app/api/media/[bucket]/[...path]/` | Authenticated/API-key 302 signed URL proxy for private Supabase Storage | `src/lib/storage/media-access.ts` | Active |
| `src/app/api/whatsapp/` | Config, verify-registration, health, send, react, broadcast, broadcast resume, media proxy, templates CRUD/sync, webhook | `src/lib/whatsapp/*` | Active |
| `src/app/api/v1/` | Public Bearer API (`me`, `contacts`, `conversations`, `messages`, `broadcasts`, `webhooks`) | `src/lib/auth/api-context.ts`, `src/lib/api/v1/*` | Active |
| `src/app/api/health/` | Unauthenticated DB probe for Docker/load balancers | `src/lib/health/` | Active |
| `src/components/ui/` | 24 shadcn/base-ui primitives (`button`, `dialog`, `table`, etc.) | Used across all pages | Active (`radio-group.tsx` & `separator.tsx` **unused**) |
| `src/components/tremor/` | `bar-chart.tsx`, `chart-colors.ts`, `get-y-axis-domain.ts`, `use-on-window-resize.ts` | `src/components/dashboard/*` | Active |
| `src/components/{agents,auth,automations,broadcasts,contacts,dashboard,flows,inbox,interactive,layout,notifications,pipelines,presence,settings}/` | Feature-specific UI modules | Consumed by corresponding `src/app/(dashboard)/` pages | Active |
| `src/hooks/` | 10 hooks/providers (`use-auth`, `use-can`, `use-realtime`, `use-theme`, `use-presence`, `use-total-unread`, `use-unread-notifications`, `use-browser-notifications`, `use-media-blob-url`, `use-broadcast-sending`) | Dashboard pages & shell | Active |
| `src/lib/` | 22 domain modules + `rate-limit.ts`, `presence.ts`, `themes.ts`, `utils.ts`, `template-status.ts` | API routes, hooks, components | Active |
| `mcp-server/` | Standalone `wacrm-mcp` stdio server wrapping `/api/v1` | External AI clients (Claude, Cursor) | Active |
| `supabase/` | 68 migrations + 4 CI SQL checks + `config.toml` | Supabase Postgres & CI | Active |
| `scripts/` | `require-node.mjs`, `reencrypt-secrets.mts` | `npm run secrets:reencrypt` | Active |

## 4. Redundant, Unused, or Duplicated Artifacts Identified

1. **Unused UI primitives**: `src/components/ui/radio-group.tsx` and `src/components/ui/separator.tsx` are never imported anywhere in `src/`.
2. **Duplicate role metadata**: `src/components/layout/sidebar.tsx:35-67` defines `ROLE_CHIP` with a comment claiming it is shared with Members tab, while `src/components/settings/role-meta.ts:21-51` defines `ROLE_META` separately for `members-tab.tsx` and `settings-overview.tsx`.
3. **Dead hardcoded labels**: `src/components/settings/settings-sections.ts:52-71` defines hardcoded English `label` strings that `settings-rail.tsx` ignores in favor of `next-intl` `t(...)`.
4. **Duplicate tag-dispatch logic**: `src/lib/automations/engine.ts:842-877` duplicates `MAX_TAG_CHAIN_DEPTH` and `tag_added` dispatch from `src/lib/contacts/tag-events.ts` to avoid a circular import.
5. **Overlapping send/broadcast endpoints**: `POST /api/whatsapp/send` vs `POST /api/v1/messages` (both wrap `sendMessageToConversation`); `POST /api/whatsapp/broadcast` (synchronous, no DB `broadcasts` row created by route) vs `POST /api/v1/broadcasts` (persists + `after()` fan-out).
6. **Broken doc link**: `.github/ISSUE_TEMPLATE/config.yml:7` links to `docs/README.md`, which does not exist.
