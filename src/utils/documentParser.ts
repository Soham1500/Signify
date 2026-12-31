export interface UploadedStudyPack {
  id: string;
  name: string;
  sourceType: 'pdf' | 'text' | 'paste';
  createdAt: string;
  sentences: string[];
}

const DOC_STORAGE_PREFIX = 'signify_docs_v1';
const MAX_SENTENCE_LEN = 240;
const MAX_SENTENCES_PER_PACK = 300;

function docsKey(userId?: string | null): string {
  return userId ? `${DOC_STORAGE_PREFIX}_${userId}` : DOC_STORAGE_PREFIX;
}

export function loadStudyPacks(userId?: string | null): UploadedStudyPack[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(docsKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as UploadedStudyPack[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStudyPacks(userId: string | null | undefined, packs: UploadedStudyPack[]): void {
  try {
    window.localStorage.setItem(docsKey(userId), JSON.stringify(packs));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Splits raw PDF/TXT/pasted text into clean, deduplicated sentences ready to read aloud
 * or teach in the Text-to-Sign sequence player.
 */
export function splitIntoSentences(rawText: string): string[] {
  if (!rawText.trim()) return [];

  // Normalize Windows line breaks and bullet symbols
  let normalized = rawText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u00a0/g, ' ')
    .replace(/[•●▪◦]/g, '\n');

  // Preserve intentional line breaks on numbered/bulleted lines and double newlines
  const blocks = normalized
    .split(/\n{2,}|\n(?=\s*(?:\d+[.)]|[-*])\s+)/)
    .map((block) =>
      block
        .replace(/^\s*(?:\d+[.)]|[-*])\s+/, '')
        .replace(/\n+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    .filter(Boolean);

  const result: string[] = [];
  const seen = new Set<string>();

  for (const block of blocks) {
    // Skip lone page numbers or tiny junk tokens
    if (/^(page\s*)?\d+\s*(\/\s*\d+)?$/i.test(block)) continue;

    // Split on sentence-ending punctuation while keeping the punctuation mark
    const parts = block.match(/[^.!?]+(?:[.!?]+|$)/g) ?? [block];
    for (let part of parts) {
      part = part.replace(/\s+/g, ' ').trim();
      if (part.length < 3 || !/[a-zA-Z0-9]/.test(part)) continue;

      // Chunk very long run-on lines cleanly on spaces
      if (part.length > MAX_SENTENCE_LEN) {
        let rest = part;
        while (rest.length > MAX_SENTENCE_LEN) {
          let cut = rest.lastIndexOf(' ', MAX_SENTENCE_LEN);
          if (cut < 40) cut = MAX_SENTENCE_LEN;
          const chunk = rest.slice(0, cut).trim();
          const key = chunk.toLowerCase();
          if (chunk.length >= 3 && !seen.has(key)) {
            seen.add(key);
            result.push(chunk);
          }
          rest = rest.slice(cut).trim();
        }
        part = rest;
      }

      const key = part.toLowerCase();
      if (part.length >= 3 && !seen.has(key)) {
        seen.add(key);
        result.push(part);
      }

      if (result.length >= MAX_SENTENCES_PER_PACK) return result;
    }
  }

  return result;
}

/**
 * Extracts selectable text from a PDF entirely in the browser using pdfjs-dist
 * (lazy-loaded so users who never upload a PDF pay zero initial bundle cost).
 */
export async function extractTextFromPdf(file: File): Promise<string> {
  const [pdfjs, workerUrlMod] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);

  pdfjs.GlobalWorkerOptions.workerSrc = workerUrlMod.default;

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;

  const pageTexts: string[] = [];
  const maxPages = Math.min(pdf.numPages, 60);

  for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let lastY: number | null = null;
    let currentLine = '';

    for (const item of content.items) {
      if (!('str' in item)) continue;
      const text = item.str;
      const y = Array.isArray(item.transform) ? item.transform[5] : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 6) {
        if (currentLine.trim()) lines.push(currentLine.trim());
        currentLine = text;
      } else {
        currentLine += (currentLine && text && !currentLine.endsWith(' ') ? ' ' : '') + text;
      }
      if (y !== null) lastY = y;
    }
    if (currentLine.trim()) lines.push(currentLine.trim());
    if (lines.length > 0) pageTexts.push(lines.join('\n'));
  }

  return pageTexts.join('\n\n');
}

export async function parseUploadedStudyFile(file: File): Promise<{
  sentences: string[];
  sourceType: 'pdf' | 'text';
}> {
  const lowerName = file.name.toLowerCase();
  const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
  const isText =
    file.type.startsWith('text/') ||
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.md') ||
    lowerName.endsWith('.csv');

  if (!isPdf && !isText) {
    throw new Error('Unsupported file type. Please upload a .pdf, .txt, .md, or .csv file.');
  }

  if (file.size > 15 * 1024 * 1024) {
    throw new Error('File is too large (max 15 MB).');
  }

  const rawText = isPdf ? await extractTextFromPdf(file) : await file.text();
  const sentences = splitIntoSentences(rawText);

  if (sentences.length === 0) {
    if (isPdf) {
      throw new Error(
        'No selectable text found in this PDF. It may be a scanned image — try a text-based PDF, a .txt file, or paste the text directly.',
      );
    }
    throw new Error('No readable sentences found in this file.');
  }

  return { sentences, sourceType: isPdf ? 'pdf' : 'text' };
}
