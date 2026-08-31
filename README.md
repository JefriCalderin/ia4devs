# Intelligent Customer Service Assistant with RAG & n8n Automation

> **Module 5.7 - AI Automation Engineer Evaluation**  
> Scalable, production-ready Customer Service AI Assistant for **Riwi Global Language Academy** in Colombia. Powered by **Retrieval-Augmented Generation (RAG)**, **OpenAI Responses/Chat API**, **n8n Workflow Automation**, an attractive visual Web Portal, and **Docker multi-container deployment**.

---

## 🌟 Key Features & Rubric Highlights

| Component | Description | Status |
| :--- | :--- | :--- |
| **Inquiry Reception** | Modern Glassmorphism Web Portal with live chat and form interaction | ✅ Completed |
| **RAG System** | Recursive chunking with overlap, semantic vector store, cosine similarity ranking | ✅ Completed |
| **Grounded Knowledge** | 3 business documents (Schedules, COP Pricing/Enrollment, CEFR Levels/Certifications) | ✅ Completed |
| **Prompt Engineering** | System prompt with role, restrictions, zero-hallucination rules & 4 few-shot examples | ✅ Completed |
| **Human Escalation** | Automatic out-of-scope detection and support ticket routing | ✅ Completed |
| **n8n Automation** | Exported `workflow.json` with Webhook trigger, RAG API call, and escalation branch | ✅ Completed |
| **Cost & Performance** | In-memory response cache with TTL (100% token savings on frequent hits) | ✅ Completed |
| **Live Metrics** | Real-time tracking of processed queries, USD cost estimation, and escalation rate | ✅ Completed |
| **Dockerization** | Multi-stage `Dockerfile` and `docker-compose.yml` (App + n8n instance) | ✅ Completed |
| **Testing & Quality** | 100% automated test suite passing (`npm test`) | ✅ Completed |

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    User([👤 Student / User]) -->|Web Form / Telegram| Ingress[🌐 Entry Channels]
    
    subgraph Automation_Layer [n8n Automation Flow]
        Ingress -->|POST /webhook/academy-query| N8N_Hook[Webhook Trigger]
        N8N_Hook --> N8N_Sanitize[Sanitize & Prepare Payload]
        N8N_Sanitize --> N8N_Req[HTTP Request to RAG Backend]
        N8N_Req --> N8N_Condition{Needs Escalation?}
        N8N_Condition -->|True| N8N_Ticket[Format Escalation Ticket]
        N8N_Ticket --> N8N_Notify[Notify Human Support Team]
        N8N_Notify --> N8N_Resp_Esc[Respond Webhook: Escalated]
        N8N_Condition -->|False| N8N_Answer[Format Direct AI Answer]
        N8N_Answer --> N8N_Resp_Ok[Respond Webhook: Answered]
    end

    subgraph Backend_RAG_Service [Node.js RAG & AI Engine]
        N8N_Req --> CacheCheck{In Cache?}
        CacheCheck -->|Hit| FastReturn[⚡ Return Cached Response (0ms, $0)]
        CacheCheck -->|Miss| ChunksRetriever[Vector Store Cosine Search]
        
        Docs[(📚 3+ Business Documents)] -->|Chunking with Overlap| ChunksRetriever
        ChunksRetriever -->|Top-K Chunks + Threshold| PromptBuilder[Prompt Engineer + Few-Shot Examples]
        PromptBuilder --> OpenAI[🤖 OpenAI Responses API (Low Temp 0.1)]
        OpenAI --> GuardRail{Out of Scope?}
        GuardRail -->|Yes| FlagEscalation[Set escalate_to_human = true]
        GuardRail -->|No| CacheSet[Save to Response Cache]
        CacheSet --> Metrics[📊 Track Metrics & Costs]
        FlagEscalation --> Metrics
    end
    
    Metrics --> API_Response[JSON Response Payload]
    FastReturn --> API_Response
    API_Response --> N8N_Condition
```

---

## 📁 Repository Structure

```
├── docs/                                  # Business knowledge base documents
│   ├── 01_courses_and_schedules.md        # Schedules, physical/virtual modalities, start dates
│   ├── 02_pricing_and_enrollment.md       # COP pricing, discounts (15% early bird), PSE payments
│   └── 03_levels_and_certifications.md    # CEFR levels (A1-C2), TOEFL/IELTS/Cambridge prep
├── src/
│   ├── config/
│   │   └── env.js                         # Environment loader and validation
│   ├── rag/
│   │   ├── documentLoader.js              # Business document reader
│   │   ├── chunker.js                     # Recursive text splitter with overlap
│   │   ├── vectorStore.js                 # Cosine similarity vector index & embeddings
│   │   └── ragService.js                  # Document indexer & context retrieval manager
│   ├── ai/
│   │   ├── prompts.js                     # System prompt, Colombian tone, few-shot examples
│   │   └── openaiClient.js                # OpenAI Chat API client & low-temperature caller
│   ├── cache/
│   │   └── responseCache.js               # In-memory query cache for token/cost savings
│   ├── metrics/
│   │   └── metricsTracker.js              # Queries, costs ($), escalation rates tracker
│   ├── routes/
│   │   ├── api.js                         # REST endpoints (/api/chat, /api/metrics, /api/health)
│   │   └── webhook.js                     # n8n webhook and escalation endpoints
│   └── server.js                          # Express application entrypoint
├── public/                                # Visual Web Interface
│   ├── index.html                         # Modern Glassmorphism UI with chat & query form
│   ├── css/
│   │   └── style.css                      # Polished styling, dark-mode gradients & animations
│   └── js/
│       └── app.js                         # Frontend logic, markdown parsing & metrics drawer
├── n8n/
│   ├── workflow.json                      # Complete exportable n8n workflow
│   └── README.md                          # n8n import & configuration guide
├── tests/
│   └── assistant.test.js                  # Automated test suite
├── Dockerfile                             # Production multi-stage Docker container
├── docker-compose.yml                     # Multi-service stack (App + n8n)
├── .env.example                           # Documented environment variables
├── package.json
└── README.md                              # This documentation
```

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js**: v18.0.0 or higher (v20+ recommended)
- **npm**: v9.0.0 or higher
- **Docker & Docker Compose** (Optional for containerized run)

### 1. Installation

```bash
# Clone or navigate to the project directory
cd Prueba

# Install dependencies
npm install
```

### 2. Environment Configuration

Copy `.env.example` to `.env` and set your OpenAI API key:

```bash
# Windows PowerShell:
Copy-Item .env.example .env

# Linux / MacOS:
cp .env.example .env
```

Edit `.env`:
```env
PORT=3000
OPENAI_API_KEY=sk-your-openai-api-key-here
OPENAI_MODEL=gpt-4o-mini
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
SIMILARITY_THRESHOLD=0.22
CACHE_TTL_SECONDS=3600
```

> **Note**: The system includes automatic graceful fallback and mock simulation for testing and demo purposes even without an active OpenAI API key.

### 3. Run Locally

```bash
# Start server in production mode
npm start

# Or start in development mode with auto-reload
npm run dev
```

Open your browser at **`http://localhost:3000`** to access the visual web portal.

---

## 🧪 Automated Testing

Run the comprehensive test suite verifying document chunking, vector retrieval, grounded answering, out-of-scope escalation, caching, and metrics:

```bash
npm test
```

Expected output:
```
✔ 1. Document Loader - Loads at least 3 business documents with content
✔ 2. Text Chunker - Splits text into chunks with proper overlap
✔ 3. Vector Store - Correctly indexes chunks and performs similarity search
✔ 4. RAG Service - Full Pipeline retrieves in-scope context accurately
✔ 5. AI Response - In-scope question returns factual answer and escalate_to_human=false
✔ 6. Escalation Logic - Out-of-scope query strictly triggers escalate_to_human=true
✔ 7. Response Cache - Reduces costs for duplicate frequent queries
✔ 8. Metrics Tracker - Accurately tracks queries, costs, and escalation rate
```

---

## 🐳 Docker Deployment

The project is fully dockerized with a multi-container stack including the Node.js RAG application and an official n8n automation instance.

```bash
# Build and start all services in detached mode
docker compose up --build -d

# Verify running containers
docker compose ps
```

- **Web Portal & API**: `http://localhost:3000`
- **n8n Automation Dashboard**: `http://localhost:5678`

To stop the containers:
```bash
docker compose down
```

---

## 🤖 n8n Workflow Automation

1. Open `http://localhost:5678` in your browser.
2. Go to **Workflows** -> **Import from File...** and select [`n8n/workflow.json`](./n8n/workflow.json).
3. Toggle the workflow to **Active**.
4. Test by sending a POST query to the webhook:

```bash
curl -X POST http://localhost:5678/webhook/academy-query \
  -H "Content-Type: application/json" \
  -d '{"query": "¿Cuánto cuesta el nivel completo en modalidad virtual en COP?"}'
```

---

## 🔌 API Reference

### `POST /api/chat`
Main conversational endpoint.

**Request Body:**
```json
{
  "query": "¿Cuáles son los horarios de clases de fin de semana y precios en COP?"
}
```

**Response (In-scope):**
```json
{
  "success": true,
  "answer": "¡Hola! En la Academia de Idiomas Riwi Global contamos con el Programa Sabatino los sábados de 8:00 a.m. a 1:00 p.m. y el valor en modalidad virtual es de $280.000 COP mensuales...",
  "escalate_to_human": false,
  "escalation_reason": null,
  "topic": "horarios",
  "sources": [
    {
      "document": "Academia de Idiomas Riwi Global - Catálogo de Cursos, Horarios y Modalidades",
      "filename": "01_courses_and_schedules.md",
      "score": 0.88
    }
  ],
  "cached": false,
  "latencyMs": 210
}
```

**Response (Out-of-scope Escalation):**
```json
{
  "success": true,
  "answer": "¡Hola! En la Academia nos especializamos en lenguas extranjeras. La consulta sobre cursos de cocina se encuentra fuera de nuestro catálogo. He transferido tu caso a un asesor humano...",
  "escalate_to_human": true,
  "escalation_reason": "Consulta fuera del catálogo oficial de la academia",
  "topic": "fuera_de_alcance",
  "sources": [],
  "cached": false,
  "latencyMs": 85
}
```

### `GET /api/metrics`
Live monitoring data.

**Response:**
```json
{
  "success": true,
  "metrics": {
    "summary": {
      "totalQueries": 42,
      "inScopeQueries": 36,
      "escalatedQueries": 6,
      "cachedQueries": 18,
      "escalationRatePercentage": "14.3%",
      "totalCostUSD": 0.00341,
      "averageLatencyMs": 145
    }
  },
  "cache": {
    "hits": 18,
    "savedTokens": 7200,
    "hitRatePercentage": "42.8%"
  }
}
```

---

## 🛡️ Business Grounding & Hallucination Prevention

1. **Strict Context Adherence**: The LLM prompt explicitly commands the model to only use facts from the `[DOCUMENTO: ...]` chunks.
2. **Threshold Verification**: If semantic similarity falls below the cutoff threshold, the query is marked as `isOutOfScope` before even invoking the LLM.
3. **Escalation Rules**: Queries asking about subjects not in the curriculum (e.g. programming, culinary, medical, legal) immediately trigger the human escalation flag and create a trackable support ticket.
4. **Low Temperature**: Set to `0.1` for maximum factual consistency and deterministic behavior.

---

## 👨‍💻 Author & Submission
- **Project**: Riwi Language Academy Customer Service Assistant with RAG & n8n
- **Module**: 5.7 - AI Automatizador
- **License**: MIT
