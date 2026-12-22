// Search over the text pieces saved for a chatbot (bots/{slug}/chunks). Pure functions, no database here.
export const CHUNK = 3000;                   // characters per saved piece
export const FULL_CTX = 150_000;             // up to this much text is given to the AI whole
const BUDGET = 24_000, MAX_PIECES = 14;      // for bigger libraries: the best pieces, at most this much text per question

const STOP = new Set('the and for are but not you all can had her was one our out has have this that with from they will what when where which who how why does did your about into than then them these those there their would could should been being were its it is in on at to of a an as be by or if so do we i me my he she us up no yes please tell give explain hello hi hey ok okay am name'.split(' '));
const stem = w => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
const words = text => (String(text).toLowerCase().match(/[\p{L}\p{N}]{2,}|\p{N}/gu) || []).map(stem).filter(w => !STOP.has(w));

/** Cut text into ~3,000 character pieces at paragraph / line / sentence ends. */
export function* pieces(text) {
  let i = 0;
  while (i < text.length) {
    let end = Math.min(i + CHUNK, text.length);
    if (end < text.length) { const cut = Math.max(text.lastIndexOf('\n', end), text.lastIndexOf('. ', end)); if (cut > i + CHUNK / 2) end = cut + 1; }
    const t = text.slice(i, end).trim(); if (t) yield t;
    i = end;
  }
}

/** pcs: saved pieces {fileId, fileName, n, text}. The file name is searchable too ("chapter 6", "worksheet", "notes"). */
export function buildKb(pcs) {
  pcs = [...pcs].sort((a, b) => a.fileName.localeCompare(b.fileName, undefined, { numeric: true }) || (a.fileId < b.fileId ? -1 : a.fileId > b.fileId ? 1 : 0) || a.n - b.n);
  const df = new Map(); let chars = 0, len = 0;
  for (const c of pcs) {
    const ws = words(c.fileName + ' ' + c.text); c.tf = new Map(); c.len = ws.length || 1; len += c.len; chars += c.text.length;
    for (const w of ws) c.tf.set(w, (c.tf.get(w) || 0) + 1);
    for (const w of c.tf.keys()) df.set(w, (df.get(w) || 0) + 1);
  }
  return { pcs, df, chars, avg: len / Math.max(1, pcs.length) };
}

const render = list => { let out = '', last = ''; for (const c of list) { if (c.fileId !== last) { out += `\n\n=== ${c.fileName} ===`; last = c.fileId; } out += '\n' + c.text; } return out; };

/** Every file, grouped by folder (a folder is usually a chapter), so "how many chapters?" can be answered. */
export function outline(kb) {
  const seen = new Set(), groups = new Map();
  for (const c of kb.pcs) {
    if (seen.has(c.fileId)) continue; seen.add(c.fileId);
    const cut = c.fileName.lastIndexOf(' › '), g = cut < 0 ? '' : c.fileName.slice(0, cut), f = cut < 0 ? c.fileName : c.fileName.slice(cut + 3);
    if (!groups.has(g)) groups.set(g, []); groups.get(g).push(f);
  }
  let out = `${seen.size} files${groups.size > 1 || [...groups.keys()][0] ? ` in ${groups.size} folder${groups.size === 1 ? '' : 's'} (a folder is usually a chapter)` : ''}:\n`, n = 0;
  for (const [g, fs] of groups) { const line = `${++n}. ${g ? g + ': ' : ''}${fs.join(', ')}\n`; if (out.length + line.length > 12000) { out += '...\n'; break; } out += line; }
  return out.trim();
}

/** What the AI gets to read for this question. */
export function contextFor(kb, question) {
  if (!kb.pcs.length) return '';
  if (kb.chars <= FULL_CTX) return 'Uploaded files:' + render(kb.pcs);          // small: everything
  const q = [...new Set(words(question))], N = kb.pcs.length, k1 = 1.4, b = 0.75;
  const num = String(question).match(/\b(?:chapter|lesson|unit|ch|l)\s*[-.:]?\s*0*(\d{1,3})\b/i)?.[1];     // "L-6", "lesson 6"
  const numRe = num && new RegExp(`\\b(?:chapter|lesson|unit)\\s*0*${num}\\b`, 'i');
  const scored = [];
  for (const c of kb.pcs) {
    let s = 0;
    for (const w of q) {
      const f = c.tf.get(w); if (!f) continue;
      const n = kb.df.get(w), idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * c.len / kb.avg));
    }
    if (numRe && numRe.test(c.fileName)) s += 8 + (/important points|notes/i.test(c.fileName) ? 2 : 0);
    if (s > 0) scored.push([c, s]);
  }
  scored.sort((x, y) => y[1] - x[1]);
  const keep = []; let used = 0;
  for (const [c] of scored) { if (keep.length >= MAX_PIECES) break; if (used + c.text.length > BUDGET) continue; keep.push(c); used += c.text.length; }
  keep.sort((a, b) => kb.pcs.indexOf(a) - kb.pcs.indexOf(b));
  return `Uploaded files (a large library, so you see the list of all files and only the passages that best match the question):\n${outline(kb)}\n\nPassages:${render(keep) || '\n(nothing matched the question)'}`;
}
