import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from project root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  aiProvider: process.env.AI_PROVIDER || (process.env.GEMINI_API_KEY ? 'gemini' : 'openai'),
  geminiApiKey: process.env.GEMINI_API_KEY || 'AQ.Ab8RN6JOw7Z_FpVeyEp9cxOFnM2XQfMOYwQQ-63UAxqVjswI8w',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  embeddingModel: process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small',
  docsPath: path.resolve(__dirname, '../../docs'),
  chunkSize: parseInt(process.env.CHUNK_SIZE || '1000', 10),
  chunkOverlap: parseInt(process.env.CHUNK_OVERLAP || '200', 10),
  similarityThreshold: parseFloat(process.env.SIMILARITY_THRESHOLD || '0.10'),
  topK: parseInt(process.env.TOP_K || '5', 10),
  cacheTtlSeconds: parseInt(process.env.CACHE_TTL_SECONDS || '3600', 10),
  cacheMaxEntries: parseInt(process.env.CACHE_MAX_ENTRIES || '500', 10),
  // Cost estimates per 1M tokens (USD)
  costPerInputToken: 0.00000015,
  costPerOutputToken: 0.00000060
};
