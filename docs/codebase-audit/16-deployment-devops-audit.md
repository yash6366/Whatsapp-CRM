# 16 — Deployment & DevOps Audit

## 1. Deployment Targets & Build Pipeline

- **Managed Node.js (Hostinger)**: Primary documented path (`README.md:128-174`). Builds Next.js 16 on Node 22 via Git push to `main`. `next.config.ts:139-161` explicitly sets `Cache-Control: private, no-store` on HTML pages to prevent Hostinger CDN from caching stale HTML against new Turbopack chunk hashes.
- **Docker / Docker Compose (`Dockerfile`, `docker-compose.yml`, `docs/docker.md`)**:
  - Multi-stage `node:22-alpine` (`deps` -> `builder` -> `runner` as non-root `nextjs` user).
  - Uses `output: "standalone"` (`next.config.ts:79`), forwarding `NEXT_PUBLIC_*` as build args and `.env.local` as runtime `env_file`, pinning container `PORT=3000`.
  - Healthcheck probes `GET /api/health` every 30s (`start_period: 15s`).
- **CI/CD (`.github/workflows/`)**:
  - `ci.yml`: Runs `lint`, `typecheck`, `mcp-server` `typecheck`, `test`, `build` on Node 22.
  - `migrations.yml`: Triggered on `supabase/**` changes; boots Supabase CLI `2.113.0` Postgres 17 container, runs `supabase db reset --local --no-seed` + 4 SQL verification scripts.

## 2. Operational & DevOps Gaps

1. **External Cron Dependency**: Automation `wait` steps and Flow `timeout` sweeps depend on an external scheduler hitting `GET /api/automations/cron` and `GET /api/flows/cron` with `x-cron-secret`. Docker Compose does not include a cron sidecar.
2. **No `mcp-server` Dependabot Coverage**: `.github/dependabot.yml` only monitors `/` (`npm` and `github-actions`), leaving `mcp-server/` dependencies unmonitored.
3. **ESLint Ignore Gap**: `eslint.config.mjs` does not ignore `mcp-server/dist/**`, which can cause lint failures if `mcp-server` is built locally before running `npm run lint`.
4. **Version Drift**: `CHANGELOG.md` documents `0.8.1` while `package.json` is at `0.8.0`.
