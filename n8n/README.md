# n8n Customer Service Automation Workflow

This folder contains the complete, production-ready n8n workflow for the **Riwi Global Language Academy Customer Service Assistant**.

## Workflow Architecture

```
[Customer Query Webhook]
          │
          ▼
[Sanitize & Prepare Payload]
          │
          ▼
[HTTP Request -> Node.js RAG API]
          │
          ▼
[IF: Needs Escalation? (json.escalate_to_human == true)]
      ├── TRUE ─────────► [Log Escalation Ticket] ──► [Notify Support Team] ──► [Respond: Escalation]
      └── FALSE ────────► [Format Direct AI Answer] ──────────────────────────► [Respond: Direct Answer]
```

## How to Import & Run in n8n

1. **Launch n8n**:
   - Via Docker Compose: `docker compose up -d` (n8n will be available at `http://localhost:5678`).
   - Or locally: `npx n8n`.

2. **Import Workflow**:
   - Open the n8n web dashboard at `http://localhost:5678`.
   - Go to **Workflows** -> **Import from File...**
   - Select [`workflow.json`](./workflow.json).

3. **Activate Workflow**:
   - Toggle the **Active** switch in the upper right corner of the canvas.

4. **Test the Webhook Trigger**:
   - Send a POST request to your n8n webhook URL (e.g. `http://localhost:5678/webhook/academy-query`):

```bash
# Test 1: In-scope query (Schedules)
curl -X POST http://localhost:5678/webhook/academy-query \
  -H "Content-Type: application/json" \
  -d '{"query": "¿Cuáles son los horarios de clases los sábados?", "sender": "camilo@test.com"}'

# Test 2: Out-of-scope query (Triggers Human Escalation)
curl -X POST http://localhost:5678/webhook/academy-query \
  -H "Content-Type: application/json" \
  -d '{"query": "¿Tienen clases de programación en Python o desarrollo de apps?", "sender": "camilo@test.com"}'
```

## Included Nodes & Features
- **Webhook Customer Query**: Entrypoint node capturing incoming payload from web forms, Telegram, WhatsApp, or Slack.
- **Sanitize & Prepare Payload**: JavaScript code node extracting and normalizing incoming parameters.
- **Call RAG & AI Backend**: HTTP Request node that invokes the Node.js RAG API (`/api/webhook/query`).
- **Check If Needs Escalation**: Conditional router checking the boolean `escalate_to_human` flag.
- **Log & Format Escalation Ticket**: Creates a high-priority ticket with unique ticket ID (`TICK-XXXXX`).
- **Notify Human Support System**: Dispatches ticket notification to support team.
- **Respond to Webhook**: Synchronous response nodes delivering the formatted reply to the caller.
