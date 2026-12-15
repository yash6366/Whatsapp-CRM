# 19 — Technical Debt

1. **Inconsistent Internal API Layer**:
   - `/api/v1/*` uses standardized `requireApiKey` + `toApiErrorResponse` + `{ data, meta? }` / `{ error: { code, message } }` envelopes, whereas the 47 internal `/api/*` routes mix `{ ok: true }`, `{ success: true }`, resource-named keys, raw DB `error.message` leaks (16 files), missing UUID validation (14 files), and unguarded `request.json()` (4 files).
2. **Database Schema vs `src/types/index.ts` Drift**:
   - 13 tables (`flows`, `flow_nodes`, `flow_runs`, `flow_run_events`, `ai_configs`, `ai_knowledge_documents`, `ai_knowledge_chunks`, `ai_usage_log`, `api_keys`, `webhook_endpoints`, `member_presence`, `automation_pending_executions`, `pending_message_statuses`) have no TypeScript interfaces in `src/types/index.ts`, and several existing interfaces omit `account_id` or newer columns.
3. **Duplicated Logic**:
   - `automations/engine.ts:842-877` duplicates `tag_added` chain-depth dispatch from `src/lib/contacts/tag-events.ts` to dodge a circular import.
   - `sidebar.tsx:35-67` (`ROLE_CHIP`) duplicates `src/components/settings/role-meta.ts:21-51` (`ROLE_META`).
   - `automations/route.ts` and `flows/*.ts` call `requireRole('agent')` and then redundantly re-query `auth.getUser()` / `profiles`.
   - `engine-send.ts` and `send-message.ts` share Meta send logic, but `engine-send.ts` omits `applyPendingMessageStatuses` and legacy CBC token self-healing.
4. **Dead / Unused Artifacts**:
   - `src/components/ui/radio-group.tsx`, `src/components/ui/separator.tsx` (unused).
   - `src/components/settings/settings-sections.ts:52-71` (unused hardcoded English `label` fields).
   - `.github/ISSUE_TEMPLATE/config.yml:7` links to non-existent `docs/README.md`.
5. **Migration Hygiene**:
   - Skipped numbers `050` and `056`; unvalidated `NOT VALID` constraint in `048`; missing `REVOKE FROM PUBLIC` on `touch_presence` (`024`).
6. **Version Drift**:
   - `CHANGELOG.md` documents `0.8.1` while `package.json` is `0.8.0`.
