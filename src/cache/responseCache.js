import { config } from '../config/env.js';

export class ResponseCache {
  constructor(ttlSeconds = config.cacheTtlSeconds, maxEntries = config.cacheMaxEntries) {
    this.ttlMs = ttlSeconds * 1000;
    this.maxEntries = maxEntries;
    this.cache = new Map(); // key -> { data, expiresAt, hits, createdAt }
    this.stats = {
      hits: 0,
      misses: 0,
      savedTokens: 0,
      savedCostEstimate: 0
    };
  }

  /**
   * Generates a normalized lookup key from the user query.
   * @param {string} query 
   * @returns {string}
   */
  _normalizeKey(query, lang = 'es') {
    if (!query) return '';
    const norm = query
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^\w\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return `${lang}:${norm}`;
  }

  /**
   * Retrieves a cached response if valid and not expired.
   * @param {string} query 
   * @param {string} lang
   * @returns {object|null}
   */
  get(query, lang = 'es') {
    const key = this._normalizeKey(query, lang);
    if (!key || !this.cache.has(key)) {
      this.stats.misses++;
      return null;
    }

    const entry = this.cache.get(key);
    const now = Date.now();

    if (now > entry.expiresAt) {
      this.cache.delete(key);
      this.stats.misses++;
      return null;
    }

    entry.hits++;
    this.stats.hits++;
    const tokens = entry.data?.usage?.total_tokens || 1200;
    const promptTok = entry.data?.usage?.prompt_tokens || 800;
    const compTok = entry.data?.usage?.completion_tokens || 400;
    this.stats.savedTokens += tokens;
    this.stats.savedCostEstimate += (promptTok * config.costPerInputToken) + (compTok * config.costPerOutputToken);

    return {
      ...entry.data,
      isCached: true,
      cacheHits: entry.hits
    };
  }

  /**
   * Caches a response.
   * @param {string} query 
   * @param {object} data 
   * @param {string} lang
   */
  set(query, data, lang = 'es') {
    const key = this._normalizeKey(query, lang);
    if (!key) return;

    // Evict oldest if reaching capacity
    if (this.cache.size >= this.maxEntries) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) this.cache.delete(firstKey);
    }

    const now = Date.now();
    this.cache.set(key, {
      data,
      createdAt: now,
      expiresAt: now + this.ttlMs,
      hits: 0
    });
  }

  /**
   * Clears the cache.
   */
  clear() {
    this.cache.clear();
  }

  getStats() {
    const totalRequests = this.stats.hits + this.stats.misses;
    const hitRate = totalRequests > 0 ? ((this.stats.hits / totalRequests) * 100).toFixed(1) : '0.0';

    return {
      cachedEntries: this.cache.size,
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRatePercentage: `${hitRate}%`,
      savedTokens: this.stats.savedTokens,
      savedCostUSD: Number(this.stats.savedCostEstimate.toFixed(6))
    };
  }
}

export const responseCache = new ResponseCache();
