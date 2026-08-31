import fs from 'fs';
import path from 'path';

/**
 * Loads markdown documents from the docs directory.
 * @param {string} docsDir - Absolute directory path
 * @returns {Array<{id: string, filename: string, title: string, content: string}>}
 */
export function loadBusinessDocuments(docsDir) {
  if (!fs.existsSync(docsDir)) {
    throw new Error(`Documents directory not found: ${docsDir}`);
  }

  const files = fs.readdirSync(docsDir).filter(file => file.endsWith('.md') || file.endsWith('.txt'));
  
  if (files.length === 0) {
    throw new Error(`No markdown or text documents found in: ${docsDir}`);
  }

  const documents = files.map((file, index) => {
    const filePath = path.join(docsDir, file);
    const content = fs.readFileSync(filePath, 'utf-8');
    
    // Extract document title from first header or filename
    const titleMatch = content.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : file.replace(/\.md$/, '');

    return {
      id: `doc_${index + 1}`,
      filename: file,
      title,
      content,
      sizeBytes: Buffer.byteLength(content, 'utf8')
    };
  });

  return documents;
}
