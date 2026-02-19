import Tesseract from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist';

// Set the worker source for pdfjs
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export interface ExtractedData {
  studentName: string;
  courseName: string;
  issueDate: string;
  rawText: string;
}

export const analyzeCertificate = async (file: File): Promise<ExtractedData> => {
  try {
    let imageSource: File | string = file;

    // Handle PDF files
    if (file.type === 'application/pdf') {
      imageSource = await convertPdfToImage(file);
    }

    const worker = await Tesseract.createWorker('eng');
    const ret = await worker.recognize(imageSource);
    await worker.terminate();

    const text = ret.data.text;
    console.log('OCR Output:', text);

    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);

    return {
      studentName: findStudentName(lines) || "Unknown Student",
      courseName: findCourseName(lines) || "Unknown Course",
      issueDate: findDate(lines) || new Date().toISOString().split('T')[0],
      rawText: text
    };

  } catch (error) {
    console.error("OCR Error:", error);
    throw new Error("Failed to extract text from certificate.");
  }
};

// Convert first page of PDF to an image (Data URL)
const convertPdfToImage = async (file: File): Promise<string> => {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument(arrayBuffer);
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(1); // Get first page

  const scale = 2.0; // Higher scale for better OCR resolution
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  canvas.height = viewport.height;
  canvas.width = viewport.width;

  if (!context) throw new Error("Canvas context not available");

  const renderContext = {
    canvasContext: context,
    viewport: viewport,
    canvas: canvas, // Add this line to satisfy types
  };

  await page.render(renderContext).promise;
  return canvas.toDataURL('image/png');
};

// Helper functions (heuristics)

function findStudentName(lines: string[]): string | null {
  const nameKeywords = ["certifies that", "presented to", "awarded to", "is hereby granted to"];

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
  const courseKeywords = ["completion of", "degree in", "course", "program", "awarded the"];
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

function findDate(lines: string[]): string | null {
  const dateRegex = /(\d{1,2}(st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w*\s+\d{4})|(\d{1,2}\/\d{1,2}\/\d{4})|(\d{4}-\d{2}-\d{2})/i;
  for (const line of lines) {
    const match = line.match(dateRegex);
    if (match) return match[0];
  }
  return null;
}
