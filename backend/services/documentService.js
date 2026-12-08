import path from 'node:path';
import { PDFParse } from 'pdf-parse';

const MAX_EXTRACTED_CHARS = 24000;

const TEXT_EXTENSIONS = new Set(['.txt', '.md', '.markdown', '.csv', '.json', '.log']);

/**
 * Extract readable text securely from an uploaded PDF or text document buffer.
 */
export const extractDocumentText = async (file) => {
  if (!file || !file.buffer) {
    const err = new Error('No document file was uploaded.');
    err.statusCode = 400;
    throw err;
  }

  const ext = path.extname(file.originalname || '').toLowerCase();
  let extractedText = '';

  if (ext === '.pdf' || file.mimetype === 'application/pdf') {
    const parser = new PDFParse({ data: file.buffer });
    try {
      const result = await parser.getText();
      extractedText = result?.text || '';
    } finally {
      await parser.destroy().catch(() => {});
    }
  } else if (TEXT_EXTENSIONS.has(ext) || file.mimetype?.startsWith('text/') || file.mimetype === 'application/json') {
    extractedText = file.buffer.toString('utf8');
  } else {
    const err = new Error(
      'Unsupported file format. Please upload a PDF, TXT, Markdown (.md), CSV, or JSON file.'
    );
    err.statusCode = 400;
    throw err;
  }

  const cleaned = extractedText.replace(/\u0000/g, '').trim();
  if (!cleaned) {
    const err = new Error(
      'Could not extract any readable text from this file. Scanned image-only PDFs are not supported.'
    );
    err.statusCode = 400;
    throw err;
  }

  const truncated = cleaned.length > MAX_EXTRACTED_CHARS;
  return {
    text: truncated ? cleaned.slice(0, MAX_EXTRACTED_CHARS) : cleaned,
    truncated,
    originalLength: cleaned.length,
    fileName: file.originalname,
    fileSize: file.size,
  };
};
