# 03 — Technology Stack

## 1. Runtime & Languages

- **Node.js**: `>=22.12.0` (`package.json:28`) — required for native `--experimental-strip-types` used by `scripts/reencrypt-secrets.mts`.
- **Package Manager**: `npm@10.9.9` (`package.json:30`).
- **Languages**:
  - **TypeScript** (`^6` in root `package.json:80`, `^5.7.0` in `mcp-server/package.json:47`, `strict: true`).
  - **SQL (PostgreSQL 17 + PL/pgSQL)** in `supabase/migrations/*.sql` and `supabase/ci/*.sql`.
  - **JavaScript / ESM** (`scripts/require-node.mjs`, `eslint.config.mjs`, `postcss.config.mjs`).

## 2. Frontend Technologies

- **Framework**: Next.js `16.4.6` (App Router, Turbopack, `output: "standalone"`).
- **UI Runtime**: React `19.2.4`, React DOM `19.2.4`.
- **Styling**: Tailwind CSS v4 (`@tailwindcss/postcss`), `tw-animate-css` `^1.4.0`, `class-variance-authority` `^0.7.1`, `clsx` `^2.1.1`, `tailwind-merge` `^3.7.1`.
- **Component Primitives**: `@base-ui/react` `^1.9.0`, `shadcn` `^4.24.1` (`base-nova` style in `components.json`), `lucide-react` `^1.77.0`, `sonner` `^2.0.8` (toasts).
- **Visualizations & Builders**:
  - `@xyflow/react` `^12.12.0` + `@dagrejs/dagre` `^3.1.3` (visual flow builder canvas & auto-layout).
  - `@dnd-kit/core` `^6.3.1`, `@dnd-kit/sortable` `^10.0.0`, `@dnd-kit/utilities` `^3.2.2` (Kanban pipeline drag-and-drop).
  - `recharts` `^3.11.0` + custom Tremor bar-chart wrappers (`src/components/tremor/`).
- **Audio / Text / Dates / i18n**:
  - `opus-recorder` `^8.0.5` + `public/opus/encoderWorker.min.js` (in-browser OGG/Opus voice note recording).
  - `linkify-react` `^4.4.0` + `linkifyjs` `^4.4.0` (URL detection in chat bubbles).
  - `date-fns` `^4.4.0` (localized date formatting).
  - `next-intl` `^4.14.9` (build-time locale selection via `NEXT_PUBLIC_APP_LOCALE` for `en`, `es`, `ko`, `pt`).

## 3. Backend, Database & Infrastructure Technologies

- **Backend**: Next.js Route Handlers (`src/app/api/**`), `src/middleware.ts`, Node `crypto` (AES-256-GCM, SHA-256, HMAC-SHA256), `undici` `^7.29.1` (DNS-pinned `Agent` for SSRF defense).
- **Database**: Supabase PostgreSQL 17 (`supabase/config.toml`) with `uuid-ossp` and `vector` (`pgvector` HNSW cosine index + `tsvector` GIN full-text search).
- **Database Access**: `@supabase/supabase-js` `^2.120.0` and `@supabase/ssr` `^0.12.7` (PostgREST queries + PL/pgSQL RPCs + `supabase_realtime` WebSockets + Supabase Storage). No ORM is used.
- **MCP Server**: `@modelcontextprotocol/sdk` `^1.31.0`, `zod` `^4.6.6` (`mcp-server/package.json`).
- **Testing & Quality**: Vitest `^5.1.2` (Node environment), ESLint `^9` (`eslint-config-next` `16.3.8`), Prettier `^3.10.2` + `prettier-plugin-tailwindcss` `^0.8.1`.
- **Containerization & CI**: Docker (`node:22-alpine` 3-stage standalone build), Docker Compose, GitHub Actions (`ci.yml`, `migrations.yml`), Supabase CLI `2.113.0` in CI.
