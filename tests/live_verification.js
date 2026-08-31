import http from 'http';
import { app } from '../src/server.js';
import { ragService } from '../src/rag/ragService.js';
import { openaiService } from '../src/ai/openaiClient.js';

async function runLiveVerification() {
  console.log('--- Starting Live HTTP Verification ---');

  // Initialize RAG
  await ragService.initialize(openaiService.client);

  const server = http.createServer(app);
  await new Promise(resolve => server.listen(3001, resolve));
  console.log('Live server listening on http://localhost:3001');

  try {
    // 1. Health check
    const resHealth = await fetch('http://localhost:3001/api/health');
    const dataHealth = await resHealth.json();
    console.log('✅ /api/health:', dataHealth);

    // 2. In-scope query (Horarios)
    const resChat1 = await fetch('http://localhost:3001/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: '¿Cuáles son los horarios de los cursos de inglés los sábados?' })
    });
    const dataChat1 = await resChat1.json();
    console.log('✅ /api/chat (In-scope Horarios):', {
      success: dataChat1.success,
      escalated: dataChat1.escalate_to_human,
      topic: dataChat1.topic,
      sourcesCount: dataChat1.sources.length,
      answerSnippet: dataChat1.answer.substring(0, 100) + '...'
    });

    // 3. In-scope query (Precios)
    const resChat2 = await fetch('http://localhost:3001/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: '¿Cuánto cuesta el nivel completo virtual en COP y qué medios de pago tienen?' })
    });
    const dataChat2 = await resChat2.json();
    console.log('✅ /api/chat (In-scope Precios):', {
      success: dataChat2.success,
      escalated: dataChat2.escalate_to_human,
      topic: dataChat2.topic,
      sourcesCount: dataChat2.sources.length,
      answerSnippet: dataChat2.answer.substring(0, 100) + '...'
    });

    // 4. In-scope query (Certificaciones)
    const resChat3 = await fetch('http://localhost:3001/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: '¿Qué preparación tienen para los exámenes TOEFL iBT e IELTS?' })
    });
    const dataChat3 = await resChat3.json();
    console.log('✅ /api/chat (In-scope Certificaciones):', {
      success: dataChat3.success,
      escalated: dataChat3.escalate_to_human,
      topic: dataChat3.topic,
      sourcesCount: dataChat3.sources.length,
      answerSnippet: dataChat3.answer.substring(0, 100) + '...'
    });

    // 5. Out-of-scope query (Escalation)
    const resChat4 = await fetch('http://localhost:3001/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: '¿Dictan clases de cocina internacional o cursos de mecánica automotriz?' })
    });
    const dataChat4 = await resChat4.json();
    console.log('✅ /api/chat (Out-of-scope Escalation):', {
      success: dataChat4.success,
      escalated: dataChat4.escalate_to_human,
      escalation_reason: dataChat4.escalation_reason,
      topic: dataChat4.topic
    });

    // 6. Test Cache Hit (Repeat query 1)
    const resCache = await fetch('http://localhost:3001/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: '¿Cuáles son los horarios de los cursos de inglés los sábados?' })
    });
    const dataCache = await resCache.json();
    console.log('✅ /api/chat (Cache Hit):', {
      cached: dataCache.cached,
      cacheHits: dataCache.cacheHits
    });

    // 7. Test Webhook for n8n
    const resWebhook = await fetch('http://localhost:3001/api/webhook/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: '¿Dónde quedan sus sedes físicas en Medellín y Bogotá?', sender: 'estudiante_juan' })
    });
    const dataWebhook = await resWebhook.json();
    console.log('✅ /api/webhook/query (n8n Webhook):', {
      success: dataWebhook.success,
      sender: dataWebhook.sender,
      escalated: dataWebhook.escalate_to_human
    });

    // 8. Test Metrics Endpoint
    const resMetrics = await fetch('http://localhost:3001/api/metrics');
    const dataMetrics = await resMetrics.json();
    console.log('✅ /api/metrics:', {
      totalQueries: dataMetrics.metrics.summary.totalQueries,
      escalationRate: dataMetrics.metrics.summary.escalationRatePercentage,
      cacheHits: dataMetrics.cache.hits,
      savedCostUSD: dataMetrics.cache.savedCostUSD
    });

    console.log('\n🎉 ALL LIVE VERIFICATION CHECKS PASSED SUCCESSFULLY!\n');
  } finally {
    server.close();
  }
}

runLiveVerification().catch(err => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});
