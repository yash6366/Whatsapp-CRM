# 05 — Frontend Architecture

## 1. Routing & Layout Hierarchy

- **Root (`src/app/layout.tsx`)**: Async Server Component loading `next-intl` locale/messages, injecting `THEME_BOOT_SCRIPT` (`<Script strategy="beforeInteractive">`) to prevent FOUC, and wrapping the tree in `NextIntlClientProvider`, `ThemeProvider`, and `<ThemedToaster />`.
- **Home (`src/app/page.tsx`)**: Server Component executing `redirect('/dashboard')`.
- **Auth Group (`src/app/(auth)/`)**: `layout.tsx` sets `robots: noindex, nofollow, nocache`. Contains `/login`, `/signup`, `/forgot-password`, `/reset-password`.
- **Invite Join (`src/app/join/[token]/page.tsx`)**: Hybrid public/authenticated page under `join/layout.tsx` (`referrer: 'no-referrer'`). Peeks invite metadata via `GET /api/invitations/[token]/peek` and redeems via `POST /api/invitations/[token]/redeem`.
- **Dashboard Group (`src/app/(dashboard)/`)**: `layout.tsx` renders `<DashboardShell>` (`dashboard-shell.tsx`), which mounts `<AuthProvider>`, redirects to `/login` if `!loading && !user`, and renders `<PresenceHeartbeat />`, `<BrowserNotificationsListener />`, `<Sidebar />`, `<Header />`, and `<AccountAccessAlert />`.

## 2. Page-to-Component-to-API Mapping (23 Pages)

| Route | Key Components | Primary Data / APIs |
|---|---|---|
| `/login`, `/signup`, `/forgot-password`, `/reset-password` | `Card`, `Input`, `Label`, `Button` | `supabase.auth.*` |
| `/join/[token]` | `Card`, `Button`, `Dialog` | `GET /api/invitations/[token]/peek`, `POST .../redeem` |
| `/dashboard` | `OverviewHeader`, `SetupChecklist`, `AttentionRow`, `KpiRow`, `MessageVolumeCard`, `ReplyQueueCard`, `PipelineCard`, `TeamCard`, `CampaignsCard`, `ActivityFeed` | `dashboard_overview` RPC, `useRealtime`, 60s polling |
| `/inbox` | `ConversationList`, `MessageThread`, `ContactSidebar`, `NewConversationDialog` | `conversations`, `messages`, `useRealtime`, `POST /api/whatsapp/send`, `POST /api/whatsapp/react`, `POST /api/ai/draft`, `POST /api/ai/autoreply/[id]` |
| `/contacts` | `ContactForm`, `ContactDetailView`, `ImportModal`, `CustomFieldsManager`, `PhoneCountrySelect` | `contacts`, `tags`, `filter_contacts_by_tags` RPC, `POST/DELETE /api/contacts/[id]/tags` |
| `/pipelines` | `PipelineBoard`, `PipelineAnalytics`, `PipelineSettings`, `DealForm` | `pipelines`, `pipeline_stages`, `deals` |
| `/broadcasts` | `GatedButton`, `Table`, `RateCell` | `broadcasts` (5s poll while `sending`) |
| `/broadcasts/new` | `Step1ChooseTemplate`, `Step2SelectAudience`, `Step3Personalize`, `Step4ScheduleSend` | `useBroadcastSending` -> `POST /api/whatsapp/broadcast`, `broadcasts`, `broadcast_recipients` |
| `/broadcasts/[id]` | `StatCard`, `FunnelChart`, `Table` | `broadcasts`, `broadcast_recipients`, `POST /api/whatsapp/broadcast/[id]/resume` |
| `/automations` | `AutomationCard`, `Switch`, `Dialog` | `automations`, `PATCH/DELETE /api/automations/[id]`, `POST .../duplicate` |
| `/automations/new`, `/automations/[id]/edit` | `AutomationBuilder` | `GET/POST /api/automations`, `GET/PATCH /api/automations/[id]` |
| `/automations/[id]/logs` | `StatusBadge`, `StepRow` | `automations`, `automation_logs` |
| `/flows` | `FlowCard`, `EmptyState`, `Dialog` | `GET/POST /api/flows`, `GET /api/flows/templates`, `DELETE /api/flows/[id]` |
| `/flows/[id]` | `FlowEditorShell`, `FlowCanvas` (`@xyflow/react`), `FlowBuilder`, `NodeConfigForm`, `ValidationPanel` | `GET/PUT/DELETE /api/flows/[id]`, `POST /api/flows/[id]/activate` |
| `/flows/[id]/runs` | `RunCard`, `EventLine` | `GET /api/flows/[id]/runs` |
| `/agents` | `AiPlayground`, `AiConfig`, `AiUsageCard` | `GET/POST/DELETE /api/ai/config`, `POST /api/ai/playground`, `GET /api/ai/usage` |
| `/notifications` | `Button` | `notifications`, Realtime `notifications-page:${accountId}` |
| `/settings` | `SettingsRail`, `SettingsOverview`, `ProfileForm`, `SecurityPanel`, `AppearancePanel`, `WhatsAppConfig`, `TemplateManager`, `QuickRepliesManager`, `FieldsAndTagsPanel`, `InboxSettings`, `DealsSettings`, `MembersTab`, `ApiKeysSettings` | `/api/account/*`, `/api/whatsapp/config*`, `/api/whatsapp/templates/*`, `/api/quick-replies*`, `/api/ai/knowledge*` |

## 3. State Management, Hooks & Localization

- **Contexts**: `AuthProvider` (`src/hooks/use-auth.tsx`), `ThemeProvider` (`src/hooks/use-theme.tsx`), `FlowEditorProvider` (`src/components/flows/flow-editor-state.tsx`).
- **RBAC UI Gating**: `useCan(action)` (`src/hooks/use-can.ts`) fails closed while `profileLoading` is true; `<RequireRole min>` (`src/components/auth/require-role.tsx`) and `<GatedButton>` disable/hide unauthorized actions.
- **i18n**: `next-intl` configured in `src/i18n/request.ts`, build-time selected via `NEXT_PUBLIC_APP_LOCALE` (`en`, `es`, `ko`, `pt`). No runtime user language switcher.

## 4. Frontend Issues Identified

1. **Missing header titles (`src/components/layout/header.tsx:21-38`)**: `/flows/*` and `/agents` are missing from `pageTitles` and fall back to `"dashboard"`, displaying "Dashboard" in the top bar.
2. **`dangerouslySetInnerHTML` with `next-intl` (`src/components/settings/whatsapp-config.tsx:687,846,996,1030-1032,1048-1049`, `src/components/contacts/import-modal.tsx:439-447`)**: Should use `t.rich(...)` instead of `t.raw`/`t.markup` + `dangerouslySetInnerHTML`.
3. **Unused UI files**: `src/components/ui/radio-group.tsx` and `src/components/ui/separator.tsx` have zero imports.
4. **Blocking `window.confirm()`**: Used in `flows/page.tsx:182`, `custom-fields-manager.tsx:155`, `flow-editor-state.tsx:432`, `quick-replies-manager.tsx:117` instead of `AlertDialog`/`Dialog`.
5. **Silent Supabase error drops**: `pipelines/page.tsx:93-98,105-110,141` (`loadStages`, `loadDeals`, `seedDefaultPipeline`) and `contacts/page.tsx:215-218` (`contact_tags`) do not surface query errors.
6. **Variable shadowing**: `automations/page.tsx:187` (`const t = AUTOMATION_TEMPLATES[slug]`) shadows `useTranslations`'s `t`.
