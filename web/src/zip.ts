import { Unzip, UnzipInflate, UnzipPassThrough } from 'fflate';

export const ZIP_MAX = 250 * 1024 * 1024;
const OK = /\.(pdf|docx|txt|md|csv|json|html?|png|jpe?g|webp)$/i;

/** Streams a (possibly huge) zip from disk in 4 MB slices, so the phone never holds the whole archive in memory. */
export async function expandZip(f: File): Promise<File[]> {
  if (f.size > ZIP_MAX) throw new Error('Zip is larger than 250 MB');
  const out: File[] = []; const pending: Promise<void>[] = []; let total = 0;
  const uz = new Unzip(entry => {
    const path = entry.name;
    if (!OK.test(path) || /(^|\/)(__MACOSX|\.)/.test(path) || pending.length >= 100) return;
    pending.push(new Promise<void>(resolve => {
      const chunks: Uint8Array[] = []; let size = 0;
      entry.ondata = (err, chunk, final) => {
        if (err) { resolve(); return; }
        size += chunk.length; total += chunk.length;
        if (size > ZIP_MAX || total > ZIP_MAX) { entry.terminate(); resolve(); return; }
        chunks.push(chunk);
        // keep the folder (chapter) in the name so identical names like ebook.pdf stay apart
        if (final) { out.push(new File(chunks as unknown as BlobPart[], path.split('/').slice(-2).join(' › '))); resolve(); }
      };
      try { entry.start(); } catch { resolve(); }   // unsupported compression: skip this entry
    }));
  });
  uz.register(UnzipInflate); uz.register(UnzipPassThrough);
  const CH = 4 * 1024 * 1024;
  try { for (let off = 0; off < f.size; off += CH) uz.push(new Uint8Array(await f.slice(off, off + CH).arrayBuffer()), off + CH >= f.size); }
  catch { throw new Error('Could not open the zip file'); }
  await Promise.all(pending);
  out.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));   // Chapter 2 before Chapter 10
  if (!out.length) throw new Error('No supported files inside the zip');
  return out;
}
