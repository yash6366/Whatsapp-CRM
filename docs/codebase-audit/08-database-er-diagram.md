# 08 — Database ER Diagram

```mermaid
erDiagram
  accounts ||--o{ profiles : "has members"
  accounts ||--o{ account_invitations : "invites"
  accounts ||--o| whatsapp_config : "connects WABA"
  accounts ||--o| ai_configs : "configures AI"
  accounts ||--o{ api_keys : "issues"
  accounts ||--o{ webhook_endpoints : "dispatches"
  accounts ||--o{ contacts : "owns"
  accounts ||--o{ tags : "defines"
  accounts ||--o{ custom_fields : "defines"
  accounts ||--o{ pipelines : "owns"
  accounts ||--o{ broadcasts : "runs"
  accounts ||--o{ automations : "runs"
  accounts ||--o{ flows : "runs"
  accounts ||--o{ message_templates : "owns"
  accounts ||--o{ quick_replies : "owns"
  accounts ||--o{ notifications : "scopes"
  accounts ||--o{ member_presence : "tracks"
  accounts ||--o{ pending_message_statuses : "buffers"

  contacts ||--o{ contact_tags : "tagged"
  tags ||--o{ contact_tags : "applied to"
  contacts ||--o{ contact_custom_values : "has values"
  custom_fields ||--o{ contact_custom_values : "defines"
  contacts ||--o{ contact_notes : "has notes"
  contacts ||--o| conversations : "per account thread"
  contacts ||--o{ deals : "linked"
  contacts ||--o{ broadcast_recipients : "receives"
  contacts ||--o{ flow_runs : "participates"

  conversations ||--o{ messages : "contains"
  conversations ||--o{ message_reactions : "has reactions"
  conversations ||--o{ deals : "linked"
  conversations ||--o{ flow_runs : "hosts"
  conversations ||--o{ ai_usage_log : "logs"
  messages ||--o{ message_reactions : "receives"
  messages ||--o{ messages : "reply_to"

  pipelines ||--o{ pipeline_stages : "has stages"
  pipeline_stages ||--o{ deals : "contains"
  pipelines ||--o{ deals : "owns"

  broadcasts ||--o{ broadcast_recipients : "targets"

  automations ||--o{ automation_steps : "has steps"
  automation_steps ||--o{ automation_steps : "parent branch"
  automations ||--o{ automation_logs : "logs"
  automations ||--o{ automation_pending_executions : "parks"
  automation_logs ||--o{ automation_pending_executions : "tracks"

  flows ||--o{ flow_nodes : "has nodes"
  flows ||--o{ flow_runs : "executes"
  flow_runs ||--o{ flow_run_events : "records"

  ai_knowledge_documents ||--o{ ai_knowledge_chunks : "chunked into"
```
