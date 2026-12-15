# 11 — Application Workflows

## 1. Application Startup & Request Initialization

- **Server Startup**: Next.js 16 standalone server boots `next.config.ts` (applying security headers and `Cache-Control: no-store` / `private, no-store`). No background workers start inside the Node process.
- **Browser Initialization**:
  1. `src/app/layout.tsx` loads `next-intl` locale messages and injects `THEME_BOOT_SCRIPT` before hydration.
  2. `src/middleware.ts` intercepts every non-static request, calls `supabase.auth.getUser()` to refresh JWT cookies, and enforces route guards.
  3. `DashboardShell` (`src/app/(dashboard)/dashboard-shell.tsx`) mounts `AuthProvider`, which loads `profiles` + `accounts`, and mounts `PresenceHeartbeat` (`touch_presence` every 30s) and `BrowserNotificationsListener`.

## 2. Inbound WhatsApp Webhook Workflow

```mermaid
sequenceDiagram
  autonumber
  participant Meta as Meta Cloud API
  participant WH as POST /api/whatsapp/webhook
  participant Sig as webhook-signature + app-binding
  participant DB as Supabase Postgres (Admin)
  participant Flow as flows/engine.ts
  participant Auto as automations/engine.ts
  participant AI as ai/auto-reply.ts
  participant Hook as webhooks/deliver.ts

  Meta->>WH: POST payload + X-Hub-Signature-256
  WH->>WH: readCappedBody (max 4 MiB)
  WH->>Sig: verifyMetaWebhookSignature(rawBody, sig)
  alt Invalid signature
    Sig-->>WH: false
    WH-->>Meta: 401 Unauthorized
  end
  WH-->>Meta: 200 { status: "received" } (via after() async)
  WH->>DB: Lookup whatsapp_config by phone_number_id / waba_id
  WH->>Sig: isSignedByAccountApp(config, signer)
  WH->>DB: Upsert contact (E.164 / BSUID) & conversation
  WH->>DB: Insert message (idempotent on conversation_id, message_id)
  opt mirror_inbound_media = true
    WH->>Meta: Download media (<=16 MiB) & upload to chat-media bucket
  end
  WH->>Flow: dispatchInboundToFlows()
  alt Flow did not handle
    WH->>Auto: resumeAwaitingReply() / runAutomationsForTrigger()
    alt No active inbound automation & unassigned & enabled
      WH->>AI: dispatchInboundToAiReply()
    end
  end
  WH->>Hook: dispatchWebhookEvent("message.received")
```

## 3. Outbound Agent Message Workflow

```mermaid
sequenceDiagram
  autonumber
  participant UI as Inbox MessageComposer
  participant API as POST /api/whatsapp/send
  participant Auth as requireRole("agent")
  participant Send as sendMessageToConversation
  participant Meta as Meta Graph API
  participant DB as Supabase Postgres

  UI->>API: POST { conversation_id, content_type, ... }
  API->>Auth: Verify session + account_role >= agent
  API->>Send: validateSendMessageParams + sendMessageToConversation
  Send->>DB: Load conversation + contact + whatsapp_config
  Send->>Send: decrypt(config.access_token)
  Send->>Meta: POST /{phone_number_id}/messages (with phoneVariants retry)
  Meta-->>Send: { messages: [{ id: wamid }] }
  Send->>DB: Insert messages (sender_type="agent", status="sent")
  Send->>DB: applyPendingMessageStatuses + update conversation preview
  Send->>DB: Pause active flow_runs (status="paused_by_agent")
  Send-->>API: { message_id, whatsapp_message_id }
  API-->>UI: 200 JSON (Realtime pushes message to thread)
```

## 4. Public API (`/api/v1/*`) & MCP Request Lifecycle

```mermaid
sequenceDiagram
  autonumber
  participant MCP as wacrm-mcp / API Client
  participant Route as /api/v1/* Route Handler
  participant Ctx as requireApiKey(req, scope)
  participant RL as checkRateLimit (120/min)
  participant DB as Supabase (Admin)

  MCP->>Route: HTTP + Authorization: Bearer wacrm_live_...
  Route->>Ctx: Extract & SHA-256 hash key
  Ctx->>DB: Lookup api_keys by key_hash (check revoked/expired)
  Ctx->>RL: Check apikey:<id> fixed window
  alt Rate limited
    RL-->>Route: 429 + Retry-After
  end
  Ctx->>Ctx: Verify scope in row.scopes
  Route->>DB: Execute account_id-scoped query / mutation
  Route-->>MCP: 200/201/202 { data, meta? }
  Note over Ctx,DB: after() updates api_keys.last_used_at
```
