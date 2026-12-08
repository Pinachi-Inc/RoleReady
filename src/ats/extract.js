// Browser only: turns the chosen resume file into text. Nothing here sends the file anywhere.
import { toLines, lineText, pageText, detectColumns } from './layout.js';

const MAX_BYTES = 10 * 1024 * 1024;
const MAX_CHARS = 60000;
const MAX_PAGES = 5;

// pdf.js loads on first use only (same loader as components/PdfPreview.jsx).
let pdfjsPromise = null;
const loadPdfjs = () => (pdfjsPromise ||= (async () => {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.js');
  const { default: workerSrc } = await import('pdfjs-dist/legacy/build/pdf.worker.min.js?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
  return pdfjs;
})());

const UNSUPPORTED = 'We can read PDF, DOCX or plain text. Save your resume as one of those and try again.';
const BAD_PDF = 'We couldn\'t open this PDF. If it is password-protected, remove the password or paste the text instead.';

async function readPdf(file) {
  const pdfjs = await loadPdfjs();
  let doc;
  try {
    doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  } catch {
    throw new Error(BAD_PDF);
  }
  try {
    const pageData = [];
    const texts = [];
    const last = Math.min(doc.numPages, MAX_PAGES);
    for (let n = 1; n <= last; n += 1) {
      const page = await doc.getPage(n);
      const width = page.getViewport({ scale: 1 }).width;
      const content = await page.getTextContent();
      const items = content.items
        .filter((it) => typeof it.str === 'string' && it.str.trim() !== '')
        .map((it) => ({ str: it.str, x: it.transform[4], y: it.transform[5], width: it.width || 0 }));
      const lines = toLines(items);
      pageData.push({ width, lines });
      texts.push(pageText(lines));
    }
    return {
      text: texts.join('\n\n').slice(0, MAX_CHARS),
      kind: 'pdf',
      pages: doc.numPages,
      meta: { columns: detectColumns(pageData) },
    };
  } catch (err) {
    if (err instanceof Error && err.message === BAD_PDF) throw err;
    throw new Error(BAD_PDF);
  } finally {
    doc.destroy?.();
  }
}

async function readDocx(file) {
  const { parseDocx } = await import('./docx.js');
  const parsed = parseDocx(new Uint8Array(await file.arrayBuffer()));
  const { text, ...meta } = parsed;
  return { text: text.slice(0, MAX_CHARS), kind: 'docx', pages: null, meta };
}

export async function readResumeFile(file) {
  if (file.size > MAX_BYTES) throw new Error('That file is over 10 MB. Try a smaller export or paste the text instead.');
  const name = String(file.name || '').toLowerCase();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return readPdf(file);
  if (name.endsWith('.docx')) return readDocx(file);
  if (name.endsWith('.txt') || file.type === 'text/plain') {
    return { text: (await file.text()).slice(0, MAX_CHARS), kind: 'text', pages: null, meta: {} };
  }
  throw new Error(UNSUPPORTED);
}

export const textResume = (text) => ({ text: String(text || '').slice(0, MAX_CHARS), kind: 'text', pages: null, meta: {} });

export { lineText };
