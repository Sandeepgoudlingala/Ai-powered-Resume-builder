import { generateModelContent } from '../config/gemini.config.js';

/**
 * Extracts plain text from a PDF buffer using Gemini's native PDF understanding.
 *
 * This completely avoids pdfjs-dist (and any library that wraps it like pdf-parse),
 * which crash in Vercel serverless because they cannot load a Web Worker.
 *
 * Gemini Flash natively understands PDFs via inline base64 data — no parsing
 * library required at all.
 */
const extractTextFromPdf = async (buffer) => {
  const base64Data = buffer.toString('base64');

  const response = await generateModelContent([
    {
      role: 'user',
      parts: [
        {
          inlineData: {
            mimeType: 'application/pdf',
            data: base64Data,
          },
        },
        {
          text: 'Extract ALL text content from this PDF resume. Return ONLY the raw extracted text, preserving the original structure and order of sections (contact info, summary, experience, education, skills, projects, certifications). Do not add any commentary or formatting — just the text.',
        },
      ],
    },
  ]);

  if (typeof response.text !== 'string' || !response.text.trim()) {
    const error = new Error('Could not extract text from PDF. Please try a different file.');
    error.statusCode = 422;
    throw error;
  }
  return response.text;
};

export default extractTextFromPdf;