import test from 'node:test';
import assert from 'node:assert';
import path from 'path';
import { fileURLToPath } from 'url';
import { loadBusinessDocuments } from '../src/rag/documentLoader.js';
import { TextChunker } from '../src/rag/chunker.js';
import { InMemoryVectorStore } from '../src/rag/vectorStore.js';
import { RAGService } from '../src/rag/ragService.js';
import { OpenAIService } from '../src/ai/openaiClient.js';
import { ResponseCache } from '../src/cache/responseCache.js';
import { MetricsTracker } from '../src/metrics/metricsTracker.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DOCS_DIR = path.resolve(__dirname, '../docs');

test('1. Document Loader - Loads at least 3 business documents with content', () => {
  const documents = loadBusinessDocuments(DOCS_DIR);
  assert.ok(documents.length >= 3, `Expected at least 3 documents, got ${documents.length}`);
  
  documents.forEach(doc => {
    assert.ok(doc.title && doc.title.length > 0, `Document ${doc.filename} must have a title`);
    assert.ok(doc.content && doc.content.length > 100, `Document ${doc.filename} must have substantial content`);
    assert.ok(doc.filename.endsWith('.md'), `Document ${doc.filename} should be markdown`);
  });
});

test('2. Text Chunker - Splits text into chunks with proper overlap', () => {
  const chunkSize = 300;
  const chunkOverlap = 60;
  const chunker = new TextChunker(chunkSize, chunkOverlap);
  const sampleDoc = [{
    id: 'test_doc_1',
    filename: 'test.md',
    title: 'Test Document',
    content: 'Párrafo uno con información detallada de prueba sobre horarios y clases de inglés.\n\n' +
             'Párrafo dos con información adicional sobre precios en pesos colombianos y descuentos vigentes.\n\n' +
             'Párrafo tres con detalles sobre certificaciones internacionales TOEFL y exámenes Cambridge.'
  }];

  const chunks = chunker.chunkDocuments(sampleDoc);
  assert.ok(chunks.length > 0, 'Chunker should generate at least one chunk');
  chunks.forEach(chunk => {
    assert.ok(chunk.chunkId.includes('test_doc_1'), 'Chunk ID must include doc ID');
    assert.ok(chunk.text.length > 0, 'Chunk must contain text');
    assert.strictEqual(chunk.filename, 'test.md');
  });
});

test('3. Vector Store - Correctly indexes chunks and performs similarity search', async () => {
  const vectorStore = new InMemoryVectorStore();
  const testChunks = [
    { chunkId: 'c1', docId: 'd1', docTitle: 'Horarios', filename: '01.md', text: 'Los horarios de clase son los sábados de 8:00 am a 1:00 pm en jornada de fin de semana.' },
    { chunkId: 'c2', docId: 'd2', docTitle: 'Precios', filename: '02.md', text: 'El precio mensual en modalidad virtual es de 280.000 COP y se recibe pago por PSE.' },
    { chunkId: 'c3', docId: 'd3', docTitle: 'Exámenes', filename: '03.md', text: 'Ofrecemos cursos intensivos de 8 semanas de preparación para exámenes IELTS y TOEFL.' }
  ];

  await vectorStore.addChunks(testChunks);
  const stats = vectorStore.getStats();
  assert.strictEqual(stats.totalChunks, 3, 'VectorStore must index 3 chunks');

  // Search query for schedules
  const resultsSchedules = await vectorStore.similaritySearch('¿Cuáles son los horarios de los sábados?');
  assert.ok(resultsSchedules.length > 0, 'Should return results');
  assert.strictEqual(resultsSchedules[0].id, 'c1', 'Top result for schedules query must be chunk c1');

  // Search query for prices
  const resultsPricing = await vectorStore.similaritySearch('¿Cuánto cuesta el curso virtual y puedo pagar con PSE?');
  assert.ok(resultsPricing.length > 0, 'Should return results');
  assert.strictEqual(resultsPricing[0].id, 'c2', 'Top result for pricing query must be chunk c2');
});

test('4. RAG Service - Full Pipeline retrieves in-scope context accurately', async () => {
  const ragService = new RAGService({ docsPath: DOCS_DIR });
  await ragService.initialize();

  const query = '¿Cuáles son los horarios de clases de los fines de semana?';
  const { context, relevantChunks, isOutOfScope } = await ragService.retrieveContext(query);

  assert.strictEqual(isOutOfScope, false, 'In-scope query must not be flagged out of scope');
  assert.ok(relevantChunks.length > 0, 'Must retrieve relevant chunks');
  assert.ok(context.toLowerCase().includes('sábado') || context.toLowerCase().includes('horario'), 'Context must contain schedule keywords');
});

test('5. AI Response - In-scope question returns factual answer and escalate_to_human=false', async () => {
  const aiService = new OpenAIService();
  const ragService = new RAGService({ docsPath: DOCS_DIR });
  await ragService.initialize();

  const query = '¿Cuánto cuesta el nivel completo en modalidad virtual en COP?';
  const { context, isOutOfScope } = await ragService.retrieveContext(query);
  const result = await aiService.generateResponse(query, context, isOutOfScope);

  assert.strictEqual(result.escalate_to_human, false, 'In-scope pricing question must not escalate');
  assert.strictEqual(result.topic, 'precios');
  assert.ok(result.answer.includes('1.850.000') || result.answer.includes('COP') || result.answer.includes('Virtual'), 'Answer must contain pricing details');
});

test('6. Escalation Logic - Out-of-scope query strictly triggers escalate_to_human=true', async () => {
  const aiService = new OpenAIService();
  const query = '¿Tienen clases de programación en Python, JavaScript o cursos de cocina gourmet?';
  
  // Simulated out-of-scope retrieval
  const result = await aiService.generateResponse(query, '', true);

  assert.strictEqual(result.escalate_to_human, true, 'Out of scope query MUST escalate to human');
  assert.strictEqual(result.topic, 'fuera_de_alcance');
  assert.ok(result.escalation_reason !== null, 'Escalation reason must be specified');
  assert.ok(result.answer.toLowerCase().includes('asesor') || result.answer.toLowerCase().includes('humano'), 'Answer must inform user about human handoff');
});

test('7. Response Cache - Reduces costs for duplicate frequent queries', () => {
  const cache = new ResponseCache(3600);
  const query = '¿Cuáles son los horarios de fin de semana?';
  const mockResponse = {
    answer: 'Los sábados de 8am a 1pm',
    escalate_to_human: false,
    topic: 'horarios'
  };

  assert.strictEqual(cache.get(query), null, 'First request should be a cache miss');

  cache.set(query, mockResponse);

  const cachedResult = cache.get(query);
  assert.ok(cachedResult !== null, 'Second request should be a cache hit');
  assert.strictEqual(cachedResult.isCached, true);
  assert.strictEqual(cachedResult.answer, mockResponse.answer);

  const stats = cache.getStats();
  assert.strictEqual(stats.hits, 1);
  assert.strictEqual(stats.misses, 1);
  assert.ok(stats.savedTokens > 0, 'Cache hit must record saved tokens');
});

test('8. Metrics Tracker - Accurately tracks queries, costs, and escalation rate', () => {
  const tracker = new MetricsTracker();

  // Record 1 standard in-scope query
  tracker.recordQuery({
    query: 'Horarios de inglés',
    promptTokens: 250,
    completionTokens: 100,
    escalated: false,
    topic: 'horarios',
    cached: false,
    latencyMs: 180
  });

  // Record 1 escalated query
  tracker.recordQuery({
    query: 'Cursos de Python',
    promptTokens: 200,
    completionTokens: 50,
    escalated: true,
    escalationReason: 'Fuera de catálogo',
    topic: 'fuera_de_alcance',
    cached: false,
    latencyMs: 120
  });

  const { summary } = tracker.getMetrics();
  assert.strictEqual(summary.totalQueries, 2);
  assert.strictEqual(summary.inScopeQueries, 1);
  assert.strictEqual(summary.escalatedQueries, 1);
  assert.strictEqual(summary.escalationRatePercentage, '50.0%');
  assert.ok(summary.totalCostUSD > 0, 'Cost in USD must be greater than 0');
});
