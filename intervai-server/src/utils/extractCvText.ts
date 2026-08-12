import { createRequire } from 'module';

const require = createRequire(import.meta.url);

type UploadedCv = {
  originalname?: string;
  mimetype?: string;
  buffer: Buffer;
};

const MAX_CHARS = 20000;

export const extractCvText = async (
  file?: UploadedCv,
  fallbackText = ''
): Promise<string> => {
  if (fallbackText.trim()) {
    return fallbackText.trim().slice(0, MAX_CHARS);
  }

  if (!file?.buffer?.length) {
    return '';
  }

  const name = (file.originalname || '').toLowerCase();
  const mime = file.mimetype || '';

  if (mime.startsWith('text/') || name.endsWith('.txt') || name.endsWith('.md')) {
    return file.buffer.toString('utf8').slice(0, MAX_CHARS);
  }

  if (mime === 'application/pdf' || name.endsWith('.pdf')) {
    const { PDFParse } = await import('pdf-parse');
    const parser = new PDFParse({ data: file.buffer });
    try {
      const parsed = await parser.getText();
      return String(parsed.text || '').trim().slice(0, MAX_CHARS);
    } finally {
      await parser.destroy();
    }
  }

  if (name.endsWith('.docx') || mime.includes('wordprocessingml')) {
    const mammoth = require('mammoth') as {
      extractRawText: (input: { buffer: Buffer }) => Promise<{ value?: string }>;
    };
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    return String(result.value || '').trim().slice(0, MAX_CHARS);
  }

  return file.buffer.toString('utf8').trim().slice(0, MAX_CHARS);
};
