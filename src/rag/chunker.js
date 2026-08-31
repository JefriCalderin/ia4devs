/**
 * Recursively splits text into chunks with specified chunk size and overlap.
 * Preserves semantic boundaries like paragraphs, sentences, and line breaks.
 */
export class TextChunker {
  constructor(chunkSize = 450, chunkOverlap = 90) {
    if (chunkOverlap >= chunkSize) {
      throw new Error('chunkOverlap must be strictly smaller than chunkSize');
    }
    this.chunkSize = chunkSize;
    this.chunkOverlap = chunkOverlap;
    this.separators = ['\n\n## ', '\n\n### ', '\n\n', '\n', '. ', ', ', ' '];
  }

  /**
   * Chunks an array of loaded documents.
   * @param {Array<{id: string, filename: string, title: string, content: string}>} documents 
   * @returns {Array<{chunkId: string, docId: string, docTitle: string, filename: string, text: string, index: number}>}
   */
  chunkDocuments(documents) {
    const allChunks = [];

    for (const doc of documents) {
      const docChunks = this.splitText(doc.content);
      docChunks.forEach((chunkText, idx) => {
        allChunks.push({
          chunkId: `${doc.id}_chunk_${idx}`,
          docId: doc.id,
          docTitle: doc.title,
          filename: doc.filename,
          text: chunkText.trim(),
          charCount: chunkText.trim().length,
          index: idx
        });
      });
    }

    return allChunks;
  }

  /**
   * Splits a single text into overlapping chunks.
   * @param {string} text 
   * @returns {string[]}
   */
  splitText(text) {
    const rawChunks = this._recursiveSplit(text, this.separators);
    return this._mergeWithOverlap(rawChunks);
  }

  _recursiveSplit(text, separators) {
    const finalChunks = [];
    let separator = separators[separators.length - 1];
    let newSeparators = [];

    for (let i = 0; i < separators.length; i++) {
      const s = separators[i];
      if (s === '') {
        separator = s;
        break;
      }
      if (text.includes(s)) {
        separator = s;
        newSeparators = separators.slice(i + 1);
        break;
      }
    }

    const splits = separator ? text.split(separator) : text.split('');
    const goodSplits = [];

    for (const s of splits) {
      if (s.trim().length === 0) continue;
      if (s.length < this.chunkSize) {
        goodSplits.push(s);
      } else {
        if (goodSplits.length > 0) {
          finalChunks.push(goodSplits.join(separator));
          goodSplits.length = 0;
        }
        if (newSeparators.length === 0) {
          finalChunks.push(s);
        } else {
          const subSplits = this._recursiveSplit(s, newSeparators);
          finalChunks.push(...subSplits);
        }
      }
    }

    if (goodSplits.length > 0) {
      finalChunks.push(goodSplits.join(separator));
    }

    return finalChunks;
  }

  _mergeWithOverlap(pieces) {
    const merged = [];
    let currentChunk = '';

    for (let i = 0; i < pieces.length; i++) {
      const piece = pieces[i].trim();
      if (!piece) continue;

      if (!currentChunk) {
        currentChunk = piece;
      } else if (currentChunk.length + piece.length + 1 <= this.chunkSize) {
        currentChunk += '\n' + piece;
      } else {
        merged.push(currentChunk);

        // Apply overlap from end of currentChunk
        if (this.chunkOverlap > 0 && currentChunk.length > this.chunkOverlap) {
          const overlapSlice = currentChunk.slice(-this.chunkOverlap);
          currentChunk = overlapSlice + '\n' + piece;
        } else {
          currentChunk = piece;
        }
      }
    }

    if (currentChunk.trim()) {
      merged.push(currentChunk.trim());
    }

    return merged;
  }
}
