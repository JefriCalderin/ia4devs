import express from 'express';
import { ragService } from '../rag/ragService.js';
import { openaiService } from '../ai/openaiClient.js';
import { responseCache } from '../cache/responseCache.js';
import { metricsTracker } from '../metrics/metricsTracker.js';

export const webhookRouter = express.Router();

/**
 * POST /api/webhook/query
 * Specialized endpoint for n8n HTTP Request node and Telegram/WhatsApp bots.
 */
webhookRouter.post('/query', async (req, res) => {
  const startTime = Date.now();
  // Support multiple common field names from webhooks: query, message, text, body
  const query = req.body.query || req.body.message || req.body.text || req.body.body;
  const sender = req.body.sender || req.body.user_id || req.body.from || 'anonymous_student';
  const channel = req.body.channel || req.body.source || 'n8n_webhook';

  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Message or query content is required in webhook payload.'
    });
  }

  const cleanQuery = query.trim();

  try {
    // 1. Check Cache
    const cached = responseCache.get(cleanQuery);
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
        sender,
        channel,
        cached: true,
        latencyMs
      });
    }

    // 2. RAG Retrieval
    const { context, relevantChunks, isOutOfScope, highestScore } = await ragService.retrieveContext(
      cleanQuery,
      openaiService.client
    );

    // 3. AI Generation
    const aiResult = await openaiService.generateResponse(cleanQuery, context, isOutOfScope);
    const latencyMs = Date.now() - startTime;

    const sources = relevantChunks.map(c => ({
      document: c.metadata.docTitle,
      filename: c.metadata.filename,
      score: Number(c.score.toFixed(3))
    }));

    const payload = {
      answer: aiResult.answer,
      escalate_to_human: aiResult.escalate_to_human,
      escalation_reason: aiResult.escalation_reason,
      topic: aiResult.topic,
      sources,
      sender,
      channel,
      highestRelevanceScore: Number(highestScore.toFixed(3)),
      cached: false,
      latencyMs
    };

    if (!aiResult.escalate_to_human) {
      responseCache.set(cleanQuery, payload);
    }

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
      ...payload
    });
  } catch (error) {
    console.error(`[Webhook] Error: ${error.message}`);
    return res.status(500).json({
      success: false,
      error: error.message,
      escalate_to_human: true,
      escalation_reason: 'Error interno en backend RAG'
    });
  }
});

/**
 * POST /api/webhook/escalate
 * Webhook receiver for human escalations triggered by n8n workflow.
 */
webhookRouter.post('/escalate', (req, res) => {
  const ticketId = `TICK-${Date.now().toString(36).toUpperCase()}`;
  const { query, reason, sender, channel } = req.body;

  console.log(`[Escalation Ticket Generated: ${ticketId}] User: ${sender}, Query: "${query}", Reason: "${reason}"`);

  res.json({
    success: true,
    ticketId,
    status: 'assigned_to_human_agent',
    message: `Ticket ${ticketId} dispatched to admissions coordinator team.`,
    timestamp: new Date().toISOString()
  });
});
