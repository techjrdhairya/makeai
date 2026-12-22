import { API } from './api';

export const MAX_FILE = 250 * 1024 * 1024;     // per file / zip
const SERVER_MAX = 14 * 1024 * 1024;           // what Gemini can take in one request (scanned PDFs, photos)
export const CAP = 5_000_000;                   // characters read from one file (a chatbot holds up to 5,000,000 in total)

async function serverExtract(file: File): Promise<string> {
  if (file.size > SERVER_MAX) throw new Error('Scans and photos over 14 MB are too big for AI reading. Split or shrink it.');
  let r: Response;
  try { r = await fetch(API + '/api/extract', { method: 'POST', headers: { 'Content-Type': file.type || 'application/octet-stream', 'x-filename': encodeURIComponent(file.name) }, body: file }); }
  catch { throw new Error('Cannot reach the server. Try again in a few seconds.'); }
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(d?.error || `Upload failed (${r.status})`);
  return String(d?.text || '');
}

// PDFs are read in the browser page by page and we stop at the character cap, so even huge PDFs stay fast.
async function pdfText(file: File): Promise<string> {
  let url = '', text = '';
  try {
    const pdfjs: any = await import('pdfjs-dist/legacy/build/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default;
    url = URL.createObjectURL(file);
    const doc = await pdfjs.getDocument({ url, disableAutoFetch: true }).promise;
    for (let i = 1; i <= doc.numPages && text.length < CAP; i++) {
      const tc = await (await doc.getPage(i)).getTextContent();
      text += tc.items.map((it: any) => (it.str ?? '') + (it.hasEOL ? '\n' : ' ')).join('') + '\n\n';
    }
  } catch { if (file.size <= SERVER_MAX) return await serverExtract(file); throw new Error('Could not read this PDF on this device. Try a smaller one.'); }
  finally { if (url) URL.revokeObjectURL(url); }
  text = text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (text.length >= 40) return text.slice(0, CAP);
  return serverExtract(file);                   // no text layer: it is a scan, let Gemini read the pages
}

async function docxText(file: File): Promise<string> {
  const m: any = await import('mammoth/mammoth.browser.js');
  return ((await (m.default ?? m).extractRawText({ arrayBuffer: await file.arrayBuffer() })).value as string).trim().slice(0, CAP);
}

async function shrinkImage(file: File): Promise<File> {
  if (file.size <= 4 * 1024 * 1024) return file;
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.85));
  if (!blob) throw new Error('Could not shrink the image');
  return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
}

/** Text of any supported file. Everything heavy happens in the browser, so size is limited by the phone, not the server. */
export async function extractFile(file: File): Promise<string> {
  if (file.size > MAX_FILE) throw new Error('Larger than 250 MB');
  const n = file.name.toLowerCase();
  if (/\.(txt|md|csv|json|html?)$/.test(n) || file.type.startsWith('text/')) return (await file.slice(0, 16 * 1024 * 1024).text()).trim().slice(0, CAP);
  if (n.endsWith('.docx')) return docxText(file);
  if (n.endsWith('.pdf')) return pdfText(file);
  if (/\.(png|jpe?g|webp)$/.test(n)) return serverExtract(await shrinkImage(file));
  throw new Error('Unsupported file type');
}
