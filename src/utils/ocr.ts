import Tesseract from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist';

// Set the worker source for pdfjs (Vite-compatible import for pdfjs-dist v5)
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

export interface ExtractedData {
  name: string;
  course: string;
  issuer: string;
  issueDate: string;
  certificateId: string | null; // extracted if found on the certificate
  rawText: string;
}

/**
 * Main OCR pipeline: Extract text from file → structure with AI/heuristics
 */
export const analyzeCertificate = async (file: File): Promise<ExtractedData> => {
  try {
    let text = '';

    // For PDFs: try direct text extraction first (much better for text-based PDFs)
    if (file.type === 'application/pdf') {
      text = await extractTextFromPdf(file);
    }

    // If no text from PDF extraction (scanned/image PDF) or it's an image, use OCR
    if (!text.trim()) {
      let imageSource: File | string = file;
      if (file.type === 'application/pdf') {
        imageSource = await convertPdfToImage(file);
      }
      const worker = await Tesseract.createWorker('eng');
      const ret = await worker.recognize(imageSource);
      await worker.terminate();
      text = ret.data.text;
    }

    // Try AI structuring (Gemini), fallback to heuristics
    let structured: ExtractedData;
    try {
      structured = await structureWithAI(text);
    } catch {
      structured = structureWithHeuristics(text);
    }

    return structured;

  } catch {
    throw new Error("Failed to extract text from certificate.");
  }
};

/**
 * AI Layer: Send raw OCR text to Gemini API to structure it
 */
const structureWithAI = async (rawText: string): Promise<ExtractedData> => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) throw new Error("No Gemini API key configured");

  const prompt = `You are a certificate data extraction AI. Extract the following fields from this certificate text. Return ONLY valid JSON, no markdown, no explanation.

Fields to extract:
- name: The person's full name the certificate is awarded to
- course: The course, program, workshop, or degree name
- issuer: The organization/institution that issued it
- issueDate: The date in YYYY-MM-DD format
- certificateId: Any certificate ID/number found (like CERTX-XXXX-XXXXXX or any alphanumeric ID), or null if not found

Certificate text:
"""
${rawText}
"""

Return JSON like:
{"name": "...", "course": "...", "issuer": "...", "issueDate": "YYYY-MM-DD", "certificateId": "..." or null}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 500
        }
      })
    }
  );

  if (!response.ok) throw new Error(`Gemini API error: ${response.status}`);

  const data = await response.json();
  const textResult = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!textResult) throw new Error("Empty AI response");

  // Parse JSON from the response (strip any markdown backticks if present)
  const cleanJson = textResult.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  const parsed = JSON.parse(cleanJson);

  return {
    name: parsed.name || "Unknown",
    course: parsed.course || "Unknown",
    issuer: parsed.issuer || "Unknown",
    issueDate: parsed.issueDate || new Date().toISOString().split('T')[0],
    certificateId: parsed.certificateId || null,
    rawText: rawText
  };
};

/**
 * Heuristic fallback: Parse OCR text using regex patterns
 */
const structureWithHeuristics = (rawText: string): ExtractedData => {
  const lines = rawText.split('\n').map(line => line.trim()).filter(line => line.length > 0);

  // Try to find certificateId pattern
  const certIdMatch = rawText.match(/CERTX-\d{4}-\d{6}/i);

  // First try key:value pattern extraction (handles "Name: X", "Course: Y" etc.)
  const kvResult = extractKeyValueFields(rawText);

  return {
    name: kvResult.name || findStudentName(lines) || "Unknown",
    course: kvResult.course || findCourseName(lines) || "Unknown",
    issuer: kvResult.issuer || findIssuer(lines) || "Unknown",
    issueDate: kvResult.issueDate || findDate(lines) || new Date().toISOString().split('T')[0],
    certificateId: certIdMatch ? certIdMatch[0] : null,
    rawText: rawText
  };
};

/**
 * Extract just the certificateId from a file (for verification-by-upload flow)
 */
export const extractCertificateId = async (file: File): Promise<string | null> => {
  try {
    const data = await analyzeCertificate(file);
    return data.certificateId;
  } catch {
    return null;
  }
};

// --- PDF Direct Text Extraction (for text-based PDFs) ---

const extractTextFromPdf = async (file: File): Promise<string> => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument(arrayBuffer);
    const pdf = await loadingTask.promise;
    const textParts: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const items = content.items as any[];

      if (items.length === 0) continue;

      // Group text items by their Y position to reconstruct lines
      let lastY: number | null = null;
      let lineBuffer = '';
      const lines: string[] = [];

      for (const item of items) {
        if (!item.str) continue;
        const y = Math.round(item.transform[5]); // Y coordinate
        if (lastY !== null && Math.abs(y - lastY) > 5) {
          // Y changed significantly → new line
          lines.push(lineBuffer.trim());
          lineBuffer = '';
        }
        lineBuffer += (lineBuffer ? ' ' : '') + item.str;
        lastY = y;
      }
      if (lineBuffer.trim()) lines.push(lineBuffer.trim());

      textParts.push(lines.filter(l => l.length > 0).join('\n'));
    }

    return textParts.join('\n').trim();
  } catch {
    return '';
  }
};

// --- PDF to Image conversion ---

const convertPdfToImage = async (file: File): Promise<string> => {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument(arrayBuffer);
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(1);

  const scale = 2.0;
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  canvas.height = viewport.height;
  canvas.width = viewport.width;

  if (!context) throw new Error("Canvas context not available");

  const renderContext = {
    canvasContext: context,
    viewport: viewport,
    canvas: canvas,
  };

  await page.render(renderContext).promise;
  return canvas.toDataURL('image/png');
};

// --- Key:Value Pattern Extraction ---

function extractKeyValueFields(rawText: string): Partial<ExtractedData> {
  const result: Partial<ExtractedData> = {};

  // Normalize the text: replace multiple spaces with single space
  const normalized = rawText.replace(/\s+/g, ' ');

  // Define known field keys and the order they might appear
  const fieldPatterns: { key: keyof ExtractedData; patterns: RegExp[] }[] = [
    {
      key: 'name',
      patterns: [
        /(?:name|recipient|student|awardee|awarded\s+to|presented\s+to|certif(?:y|ies)\s+that)\s*[:\-]\s*(.+?)(?=\s*(?:course|program|degree|issuer|institution|organization|date|$)\s*[:\-])/i,
        /(?:name|recipient|student)\s*[:\-]\s*(.+?)$/im,
      ]
    },
    {
      key: 'course',
      patterns: [
        /(?:course|program|degree|workshop|certification|subject|module)\s*[:\-]\s*(.+?)(?=\s*(?:issuer|institution|organization|date|name|$)\s*[:\-])/i,
        /(?:course|program|degree|workshop|certification)\s*[:\-]\s*(.+?)$/im,
      ]
    },
    {
      key: 'issuer',
      patterns: [
        /(?:issuer|institution|organization|university|college|issued\s+by|signed\s+by|authorized\s+by|from)\s*[:\-]\s*(.+?)(?=\s*(?:date|name|course|$)\s*[:\-])/i,
        /(?:issuer|institution|organization|university|college|issued\s+by)\s*[:\-]\s*(.+?)$/im,
      ]
    },
    {
      key: 'issueDate',
      patterns: [
        /(?:date|issue\s*date|issued\s+on|dated)\s*[:\-]\s*(.+?)(?=\s*(?:name|course|issuer|$)\s*[:\-])/i,
        /(?:date|issue\s*date|issued\s+on|dated)\s*[:\-]\s*(.+?)$/im,
      ]
    }
  ];

  // Try line-by-line first (more reliable when text has proper line breaks)
  const lines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  for (const line of lines) {
    for (const field of fieldPatterns) {
      if (result[field.key]) continue; // already found
      for (const pattern of field.patterns) {
        const match = line.match(pattern);
        if (match && match[1]?.trim()) {
          result[field.key] = match[1].trim();
          break;
        }
      }
    }
  }

  // If line-by-line didn't find all fields, try on the normalized single-line text
  for (const field of fieldPatterns) {
    if (result[field.key]) continue;
    for (const pattern of field.patterns) {
      const match = normalized.match(pattern);
      if (match && match[1]?.trim()) {
        result[field.key] = match[1].trim();
        break;
      }
    }
  }

  return result;
}

// --- Heuristic Helpers ---

function findStudentName(lines: string[]): string | null {
  const nameKeywords = ["certifies that", "presented to", "awarded to", "is hereby granted to", "this is to certify that"];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    for (const keyword of nameKeywords) {
      if (line.includes(keyword)) {
        if (lines[i + 1]) return lines[i + 1];
      }
    }
  }
  return null;
}

function findCourseName(lines: string[]): string | null {
  const courseKeywords = ["completion of", "degree in", "course", "program", "workshop", "awarded the"];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    for (const keyword of courseKeywords) {
      if (line.includes(keyword)) {
        if (line.length < 20 && lines[i + 1]) return lines[i + 1];
        return lines[i].replace(new RegExp(keyword, 'i'), '').trim();
      }
    }
  }
  return null;
}

function findIssuer(lines: string[]): string | null {
  const issuerKeywords = ["issued by", "authorized by", "signed by", "from"];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    for (const keyword of issuerKeywords) {
      if (line.includes(keyword)) {
        const afterKeyword = lines[i].replace(new RegExp(keyword, 'i'), '').trim();
        if (afterKeyword.length > 2) return afterKeyword;
        if (lines[i + 1]) return lines[i + 1];
      }
    }
  }
  return null;
}

function findDate(lines: string[]): string | null {
  const dateRegex = /(\d{1,2}(st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\s+\d{4})|(\d{1,2}\/\d{1,2}\/\d{4})|(\d{4}-\d{2}-\d{2})/i;
  for (const line of lines) {
    const match = line.match(dateRegex);
    if (match) return match[0];
  }
  return null;
}
