/**
 * Cosine similarity computation between two float arrays.
 * @param {number[]} vecA 
 * @param {number[]} vecB 
 * @returns {number}
 */
export function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

const STOP_WORDS = new Set([
  'de', 'la', 'que', 'el', 'en', 'y', 'a', 'los', 'del', 'se', 'las', 'por', 'un', 'para', 'con', 'no', 'una',
  'su', 'al', 'lo', 'como', 'mas', 'pero', 'sus', 'le', 'ya', 'o', 'este', 'si', 'porque', 'esta', 'son', 'es'
]);

/**
 * Lightweight deterministic vectorizer fallback used for offline testing or fallback.
 * Generates an n-dimensional vector based on words, bi-grams, and character n-grams.
 */
export function generateLocalEmbedding(text, dimensions = 512) {
  const vec = new Float32Array(dimensions).fill(0);
  if (!text) return Array.from(vec);

  const normalized = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const rawWords = normalized.match(/[a-z0-9$]+/g) || [];
  const words = rawWords.filter(w => w.length > 1);

  function hashString(str) {
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return Math.abs(hash);
  }

  // 1. Single Words
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const weight = STOP_WORDS.has(word) ? 0.15 : 1.0;
    const bucket = hashString(word) % dimensions;
    vec[bucket] += weight;

    // 2. Character 3-grams for subword matching
    if (!STOP_WORDS.has(word) && word.length >= 3) {
      for (let j = 0; j <= word.length - 3; j++) {
        const tri = word.substring(j, j + 3);
        const triBucket = hashString('tri_' + tri) % dimensions;
        vec[triBucket] += 0.35;
      }
    }
  }

  // 3. Word Bi-grams
  for (let i = 0; i < words.length - 1; i++) {
    const bigram = `${words[i]}_${words[i + 1]}`;
    const biBucket = hashString('bi_' + bigram) % dimensions;
    vec[biBucket] += 0.8;
  }

  // Normalize L2 norm
  let norm = 0;
  for (let i = 0; i < dimensions; i++) {
    norm += vec[i] * vec[i];
  }
  if (norm > 0) {
    const sqrtNorm = Math.sqrt(norm);
    for (let i = 0; i < dimensions; i++) {
      vec[i] /= sqrtNorm;
    }
  }

  return Array.from(vec);
}

/**
 * In-memory Vector Store for RAG with OpenAI Embeddings and local fallback.
 */
export class InMemoryVectorStore {
  constructor() {
    this.vectors = []; // Array of { id, text, metadata, vector }
  }

  /**
   * Clears existing index.
   */
  clear() {
    this.vectors = [];
  }

  /**
   * Adds and embeds chunks.
   * @param {Array<{chunkId: string, text: string, [key: string]: any}>} chunks 
   * @param {object} [openaiClient] - Optional OpenAI client instance
   * @param {string} [embeddingModel] - e.g. text-embedding-3-small
   */
  async addChunks(chunks, openaiClient = null, embeddingModel = 'text-embedding-3-small') {
    if (!chunks || chunks.length === 0) return;

    let embeddings = [];

    if (openaiClient && typeof openaiClient.embeddings?.create === 'function') {
      try {
        const texts = chunks.map(c => c.text);
        // Batch embeddings in chunks of 50
        const batchSize = 50;
        for (let i = 0; i < texts.length; i += batchSize) {
          const batch = texts.slice(i, i + batchSize);
          const res = await openaiClient.embeddings.create({
            model: embeddingModel,
            input: batch
          });
          const batchEmbeddings = res.data.map(item => item.embedding);
          embeddings.push(...batchEmbeddings);
        }
      } catch (err) {
        console.warn(`[VectorStore] OpenAI Embedding failed (${err.message}). Using resilient local vectorizer fallback.`);
        embeddings = chunks.map(c => generateLocalEmbedding(c.text));
      }
    } else {
      embeddings = chunks.map(c => generateLocalEmbedding(c.text));
    }

    chunks.forEach((chunk, idx) => {
      this.vectors.push({
        id: chunk.chunkId || `chunk_${idx}`,
        text: chunk.text,
        metadata: {
          docId: chunk.docId,
          docTitle: chunk.docTitle,
          filename: chunk.filename,
          charCount: chunk.charCount,
          index: chunk.index
        },
        vector: embeddings[idx]
      });
    });

    console.log(`[VectorStore] Indexed ${this.vectors.length} chunks successfully.`);
  }

  /**
   * Generates embedding for a single query.
   * @param {string} query 
   * @param {object} [openaiClient] 
   * @param {string} [embeddingModel] 
   * @returns {Promise<number[]>}
   */
  async embedQuery(query, openaiClient = null, embeddingModel = 'text-embedding-3-small') {
    if (openaiClient && typeof openaiClient.embeddings?.create === 'function') {
      try {
        const res = await openaiClient.embeddings.create({
          model: embeddingModel,
          input: query
        });
        return res.data[0].embedding;
      } catch (err) {
        console.warn(`[VectorStore] OpenAI Query Embedding failed (${err.message}). Using local embedding.`);
        return generateLocalEmbedding(query);
      }
    }
    return generateLocalEmbedding(query);
  }

  /**
   * Performs semantic similarity search against indexed chunks.
   * @param {string} query 
   * @param {number} [topK=4] 
   * @param {object} [openaiClient] 
   * @param {string} [embeddingModel] 
   * @returns {Promise<Array<{id: string, text: string, metadata: object, score: number}>>}
   */
  async similaritySearch(query, topK = 4, openaiClient = null, embeddingModel = 'text-embedding-3-small') {
    if (this.vectors.length === 0) {
      return [];
    }

    const queryVector = await this.embedQuery(query, openaiClient, embeddingModel);

    const scoredResults = this.vectors.map(entry => {
      const score = cosineSimilarity(queryVector, entry.vector);
      return {
        id: entry.id,
        text: entry.text,
        metadata: entry.metadata,
        score
      };
    });

    // Sort descending by similarity score
    scoredResults.sort((a, b) => b.score - a.score);

    return scoredResults.slice(0, topK);
  }

  getStats() {
    return {
      totalChunks: this.vectors.length,
      dimensions: this.vectors[0]?.vector?.length || 0
    };
  }
}
