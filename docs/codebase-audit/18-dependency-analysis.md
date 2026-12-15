# 18 — Dependency Analysis

## 1. Root Application (`package.json`)

- **Core**: `next` `16.4.6`, `react` `19.2.4`, `react-dom` `19.2.4`, `@supabase/ssr` `^0.12.7`, `@supabase/supabase-js` `^2.120.0`, `next-intl` `^4.14.9`, `undici` `^7.29.1`.
- **UI & Visualization**: `@base-ui/react` `^1.9.0`, `lucide-react` `^1.77.0`, `sonner` `^2.0.8`, `@xyflow/react` `^12.12.0`, `@dagrejs/dagre` `^3.1.3`, `@dnd-kit/core` `^6.3.1`, `@dnd-kit/sortable` `^10.0.0`, `@dnd-kit/utilities` `^3.2.2`, `recharts` `^3.11.0`, `linkify-react` `^4.4.0`, `linkifyjs` `^4.4.0`, `opus-recorder` `^8.0.5`, `date-fns` `^4.4.0`, `class-variance-authority` `^0.7.1`, `clsx` `^2.1.1`, `tailwind-merge` `^3.7.1`, `tw-animate-css` `^1.4.0`.
- **DevDependencies**: `typescript` `^6`, `vitest` `^5.1.2`, `eslint` `^9`, `eslint-config-next` `16.3.8`, `prettier` `^3.10.2`, `prettier-plugin-tailwindcss` `^0.8.1`, `shadcn` `^4.24.1`, `tailwindcss` `^4`, `@tailwindcss/postcss` `^4`, `@types/node` `^26`, `@types/react` `^19`, `@types/react-dom` `^19`.
- **Security Overrides (`package.json:83-98`)**: Explicitly pins patched versions of `postcss`, `ip-address`, `fast-uri`, `hono`, `js-yaml`, `nanoid`, `@babel/core`, `sharp`, `brace-expansion`, `proxy-addr`, `undici`, `source-map-js`, `cross-spawn`.

## 2. MCP Server (`mcp-server/package.json`)

- **Dependencies**: `@modelcontextprotocol/sdk` `^1.31.0`, `zod` `^4.6.6`.
- **DevDependencies**: `@types/node` `^22.19.0`, `typescript` `^5.7.0`.
- **Overrides**: `proxy-addr`, `ip-address`, `fast-uri`, `hono`, `@hono/node-server`, `body-parser`, `cross-spawn`, `qs`.

## 3. Observations

- **TypeScript Version Split**: Root uses `typescript ^6` while `mcp-server` uses `typescript ^5.7.0`.
- **No Unnecessary/Unused Dependencies Found in `package.json`**: All listed runtime libraries map directly to active features (e.g., `opus-recorder` for voice notes, `@xyflow/react` + `@dagrejs/dagre` for Flow Builder, `@dnd-kit/*` for Kanban, `recharts` for Dashboard/Analytics, `undici` for DNS-pinned `pinnedFetch`).
- **Audit Limitation**: Because `node_modules` is not installed locally, `npm audit` / `npm outdated` could not be executed against a live registry.
