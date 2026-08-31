import express from 'express';
import { ragService } from '../rag/ragService.js';
import { openaiService } from '../ai/openaiClient.js';
import { responseCache } from '../cache/responseCache.js';
import { metricsTracker } from '../metrics/metricsTracker.js';

export const apiRouter = express.Router();

/**
 * POST /api/chat
 * Primary query endpoint for customer queries.
 */
apiRouter.post('/chat', async (req, res) => {
  const startTime = Date.now();
  const { query, history = [], studentName = '', lang = 'en', bypassCache = false } = req.body;

  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Query parameter is required and cannot be empty.'
    });
  }

  const cleanQuery = query.trim();

  try {
    // 1. Check Cache
    if (!bypassCache) {
      const cached = responseCache.get(cleanQuery, lang);
      if (cached) {
        const latencyMs = Date.now() - startTime;
        metricsTracker.recordQuery({
          query: cleanQuery,
          promptTokens: 0,
          completionTokens: 0,
          escalated: cached.escalate_to_human,
          escalationReason: cached.escalation_reason,
          topic: cached.topic,
          cached: true,
          latencyMs
        });

        return res.json({
          success: true,
          answer: cached.answer,
          escalate_to_human: cached.escalate_to_human,
          escalation_reason: cached.escalation_reason,
          topic: cached.topic,
          sources: cached.sources || [],
          cached: true,
          cacheHits: cached.cacheHits,
          latencyMs
        });
      }
    }

    // 2. RAG Retrieval
    const { context, relevantChunks, isOutOfScope, highestScore } = await ragService.retrieveContext(
      cleanQuery,
      openaiService.client
    );

    // 3. Generate AI Response with grounded context, conversation history, student name, and target language
    const aiResult = await openaiService.generateResponse(cleanQuery, context, isOutOfScope, history, studentName, lang);
    const latencyMs = Date.now() - startTime;

    const sources = relevantChunks.map(c => ({
      document: c.metadata.docTitle,
      filename: c.metadata.filename,
      score: Number(c.score.toFixed(3)),
      preview: c.text.substring(0, 160) + '...'
    }));

    const responsePayload = {
      answer: aiResult.answer,
      escalate_to_human: aiResult.escalate_to_human,
      escalation_reason: aiResult.escalation_reason,
      topic: aiResult.topic,
      sources,
      usage: aiResult.usage,
      highestRelevanceScore: Number(highestScore.toFixed(3)),
      cached: false,
      latencyMs
    };

    // 4. Save to Cache if in-scope
    if (!aiResult.escalate_to_human) {
      responseCache.set(cleanQuery, responsePayload, lang);
    }

    // 5. Track Metrics
    metricsTracker.recordQuery({
      query: cleanQuery,
      promptTokens: aiResult.usage?.prompt_tokens || 0,
      completionTokens: aiResult.usage?.completion_tokens || 0,
      escalated: aiResult.escalate_to_human,
      escalationReason: aiResult.escalation_reason,
      topic: aiResult.topic,
      cached: false,
      latencyMs
    });

    return res.json({
      success: true,
      ...responsePayload
    });
  } catch (error) {
    console.error(`[API /chat] Error processing query: ${error.message}`, error);
    return res.status(500).json({
      success: false,
      error: 'An internal error occurred while processing your query.',
      details: error.message
    });
  }
});

/**
 * GET /api/metrics
 * Returns live cost, escalation, and activity metrics.
 */
apiRouter.get('/metrics', (req, res) => {
  const metrics = metricsTracker.getMetrics();
  const cacheStats = responseCache.getStats();

  res.json({
    success: true,
    metrics,
    cache: cacheStats
  });
});

/**
 * POST /api/metrics/reset
 * Resets metrics counters to zero.
 */
apiRouter.post('/metrics/reset', (req, res) => {
  metricsTracker.reset();
  res.json({
    success: true,
    message: 'Metrics reset successfully.'
  });
});

/**
 * GET /api/documents
 * Returns indexed documents metadata.
 */
apiRouter.get('/documents', (req, res) => {
  res.json({
    success: true,
    ...ragService.getSummary()
  });
});

/**
 * GET /api/health
 * Health check endpoint.
 */
apiRouter.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});
