import { config } from '../config/env.js';

export class MetricsTracker {
  constructor() {
    this.totalQueries = 0;
    this.escalatedQueries = 0;
    this.inScopeQueries = 0;
    this.cachedQueries = 0;
    this.totalPromptTokens = 0;
    this.totalCompletionTokens = 0;
    this.totalCostUSD = 0;
    this.totalLatencyMs = 0;
    this.recentLogs = [];
    this.maxLogs = 50;
    this.startTime = new Date();
  }

  /**
   * Records a processed query.
   * @param {object} param0 
   */
  recordQuery({
    query,
    promptTokens = 0,
    completionTokens = 0,
    escalated = false,
    escalationReason = null,
    topic = 'general',
    cached = false,
    latencyMs = 0
  }) {
    this.totalQueries++;
    this.totalLatencyMs += latencyMs;

    if (cached) {
      this.cachedQueries++;
    } else {
      this.totalPromptTokens += promptTokens;
      this.totalCompletionTokens += completionTokens;
      const queryCost = (promptTokens * config.costPerInputToken) + (completionTokens * config.costPerOutputToken);
      this.totalCostUSD += queryCost;
    }

    if (escalated) {
      this.escalatedQueries++;
    } else {
      this.inScopeQueries++;
    }

    const logEntry = {
      id: `req_${this.totalQueries}`,
      timestamp: new Date().toISOString(),
      query: query.length > 80 ? query.substring(0, 77) + '...' : query,
      escalated,
      escalationReason,
      topic,
      cached,
      promptTokens,
      completionTokens,
      latencyMs
    };

    this.recentLogs.unshift(logEntry);
    if (this.recentLogs.length > this.maxLogs) {
      this.recentLogs.pop();
    }
  }

  /**
   * Returns calculated metric dashboard data.
   */
  getMetrics() {
    const escalationRate = this.totalQueries > 0 
      ? ((this.escalatedQueries / this.totalQueries) * 100).toFixed(1) 
      : '0.0';

    const averageLatency = this.totalQueries > 0
      ? Math.round(this.totalLatencyMs / this.totalQueries)
      : 0;

    return {
      summary: {
        totalQueries: this.totalQueries,
        inScopeQueries: this.inScopeQueries,
        escalatedQueries: this.escalatedQueries,
        cachedQueries: this.cachedQueries,
        escalationRatePercentage: `${escalationRate}%`,
        totalTokens: this.totalPromptTokens + this.totalCompletionTokens,
        promptTokens: this.totalPromptTokens,
        completionTokens: this.totalCompletionTokens,
        totalCostUSD: Number(this.totalCostUSD.toFixed(6)),
        averageLatencyMs: averageLatency,
        uptimeSeconds: Math.floor((Date.now() - this.startTime.getTime()) / 1000)
      },
      recentActivity: this.recentLogs.slice(0, 10)
    };
  }

  reset() {
    this.totalQueries = 0;
    this.escalatedQueries = 0;
    this.inScopeQueries = 0;
    this.cachedQueries = 0;
    this.totalPromptTokens = 0;
    this.totalCompletionTokens = 0;
    this.totalCostUSD = 0;
    this.totalLatencyMs = 0;
    this.recentLogs = [];
    this.startTime = new Date();
  }
}

export const metricsTracker = new MetricsTracker();
