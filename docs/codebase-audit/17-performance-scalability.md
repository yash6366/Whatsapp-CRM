# 17 — Performance & Scalability

## 1. Identified Bottlenecks & Limits

1. **In-Memory Rate Limiting (`src/lib/rate-limit.ts`)**: Uses a process-local `Map` (`buckets`). Multi-instance / serverless deployments do not share rate-limit state, allowing N× bypass and inconsistent `Retry-After`.
2. **Sequential Broadcast Delivery (`src/lib/whatsapp/broadcast-core.ts:268-322`)**: `deliverBroadcast` loops sequentially over up to 1,000 recipients inside `after()`, without concurrency batching or Meta tier pacing, and without renewing the 30-minute delivery lease mid-loop. Large broadcasts risk hitting serverless `maxDuration` (`60`s on `/api/v1/broadcasts`, `300`s on `/api/whatsapp/broadcast/[id]/resume`).
3. **Synchronous `POST /api/whatsapp/broadcast`**: Unlike `/api/v1/broadcasts` (`202` + `after()`), the dashboard broadcast route processes synchronously and has no recipient cap.
4. **Missing Database Indexes on Foreign Keys & Search**:
   - `deals(contact_id)`, `deals(conversation_id)`, `broadcast_recipients(contact_id)`, `contact_notes(contact_id)`, `conversations(assigned_agent_id)`, `notifications(conversation_id)`, `ai_usage_log(conversation_id)` lack indexes.
   - `filter_contacts_by_tags` (`062`) runs `ILIKE '%' || p_search || '%'` without `pg_trgm` GIN indexes, causing sequential scans on large contact tables.
5. **Sequential `abortSignal`-less Meta API Calls (`src/lib/whatsapp/meta-api.ts`)**: Several Meta Graph API calls lack `AbortSignal.timeout`, risking hung connections under upstream degradation.
6. **Client-Side Pagination / Realtime Scaling**:
   - `useTotalUnread` (`src/hooks/use-total-unread.ts`) uses `fetchAllPages` to load all unread conversation IDs on mount and subscribes to all `conversations` Realtime events.
   - `useBrowserNotifications` (`src/hooks/use-browser-notifications.ts`) subscribes to `messages` `INSERT`s across the account.
7. **Bundle Size**: Heavy client libraries (`@xyflow/react`, `@dagrejs/dagre`, `recharts`, `@dnd-kit/*`, `opus-recorder`) are isolated to their respective feature routes (`/flows/[id]`, `/dashboard`, `/pipelines`, `/inbox`), which Next.js App Router code-splits per route.
