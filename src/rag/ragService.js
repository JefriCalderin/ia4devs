import { loadBusinessDocuments } from './documentLoader.js';
import { TextChunker } from './chunker.js';
import { InMemoryVectorStore } from './vectorStore.js';
import { config } from '../config/env.js';

export class RAGService {
  constructor(options = {}) {
    this.docsPath = options.docsPath || config.docsPath;
    this.chunkSize = options.chunkSize || config.chunkSize;
    this.chunkOverlap = options.chunkOverlap || config.chunkOverlap;
    this.similarityThreshold = options.similarityThreshold !== undefined ? options.similarityThreshold : config.similarityThreshold;
    this.topK = options.topK || config.topK;
    this.embeddingModel = options.embeddingModel || config.embeddingModel;

    this.chunker = new TextChunker(this.chunkSize, this.chunkOverlap);
    this.vectorStore = new InMemoryVectorStore();
    this.documents = [];
    this.chunks = [];
    this.isInitialized = false;
  }

  /**
   * Initializes the RAG system by loading, chunking, and embedding documents.
   * @param {object} [openaiClient]
   */
  async initialize(openaiClient = null) {
    this.chunkSize = config.chunkSize;
    this.chunkOverlap = config.chunkOverlap;
    this.similarityThreshold = config.similarityThreshold;
    this.topK = config.topK;
    this.chunker = new TextChunker(this.chunkSize, this.chunkOverlap);
    this.vectorStore = new InMemoryVectorStore();

    console.log(`[RAGService] Loading business documents from ${this.docsPath}...`);
    this.documents = loadBusinessDocuments(this.docsPath);
    console.log(`[RAGService] Loaded ${this.documents.length} business documents.`);

    this.chunks = this.chunker.chunkDocuments(this.documents);
    console.log(`[RAGService] Generated ${this.chunks.length} chunks (size: ${this.chunkSize}, overlap: ${this.chunkOverlap}).`);

    await this.vectorStore.addChunks(this.chunks, openaiClient, this.embeddingModel);
    this.isInitialized = true;
    console.log(`[RAGService] RAG Service successfully initialized and ready for queries.`);
    return {
      documentsCount: this.documents.length,
      chunksCount: this.chunks.length,
      stats: this.vectorStore.getStats()
    };
  }

  /**
   * Retrieves relevant context for a user query.
   * @param {string} query 
   * @param {object} [openaiClient] 
   * @param {number} [customTopK]
   * @returns {Promise<{context: string, relevantChunks: Array<object>, isOutOfScope: boolean, highestScore: number}>}
   */
  async retrieveContext(query, openaiClient = null, customTopK = null) {
    if (!this.isInitialized) {
      await this.initialize(openaiClient);
    }

    const k = customTopK || this.topK;
    const searchResults = await this.vectorStore.similaritySearch(
      query,
      k,
      openaiClient,
      this.embeddingModel
    );

    if (searchResults.length === 0) {
      return {
        context: '',
        relevantChunks: [],
        isOutOfScope: true,
        highestScore: 0
      };
    }

    const highestScore = searchResults[0].score;
    // Filter chunks by similarity threshold
    const initialMatches = searchResults.filter(chunk => chunk.score >= this.similarityThreshold);

    // If no chunk meets threshold, question is likely out of scope
    const isOutOfScope = initialMatches.length === 0 || highestScore < this.similarityThreshold;

    // Expand initial matches with adjacent sibling chunks from the same document
    const finalChunks = [...initialMatches];
    for (const match of initialMatches) {
      const matchIndex = match.metadata.index;
      const matchDocId = match.metadata.docId;
      const siblings = this.chunks.filter(c => c.docId === matchDocId && Math.abs(c.index - matchIndex) <= 1);
      for (const sib of siblings) {
        if (!finalChunks.some(f => f.chunkId === sib.chunkId)) {
          finalChunks.push({
            chunkId: sib.chunkId,
            text: sib.text,
            score: match.score * 0.9,
            metadata: {
              docId: sib.docId,
              docTitle: sib.docTitle,
              filename: sib.filename,
              index: sib.index
            }
          });
        }
      }
    }

    // Sort finalChunks by document index
    finalChunks.sort((a, b) => (a.metadata.index || 0) - (b.metadata.index || 0));

    const contextText = finalChunks
      .map((c, i) => `[DOCUMENTO: ${c.metadata.docTitle} | SECCIÓN ${i + 1}]\n${c.text}`)
      .join('\n\n---\n\n');

    return {
      context: contextText,
      relevantChunks: finalChunks,
      isOutOfScope,
      highestScore
    };
  }

  getSummary() {
    return {
      documents: this.documents.map(d => ({
        id: d.id,
        filename: d.filename,
        title: d.title,
        sizeBytes: d.sizeBytes
      })),
      totalChunks: this.chunks.length,
      chunkSize: this.chunkSize,
      chunkOverlap: this.chunkOverlap
    };
  }
}

// Singleton instance
export const ragService = new RAGService();
