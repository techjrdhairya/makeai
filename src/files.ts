import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

// Text is extracted in the browser; the file itself is never uploaded.
export async function readFile(file: File): Promise<string> {
  if (file.size > 10_000_000) throw new Error("Files must be under 10 MB.");
  if (!file.name.toLowerCase().endsWith(".pdf")) return file.text();
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  let text = "";
  for (let i = 1; i <= pdf.numPages && text.length <= 100000; i++) {
    const content = await (await pdf.getPage(i)).getTextContent();
    text += content.items.map((it) => ("str" in it ? it.str + (it.hasEOL ? "\n" : " ") : "")).join("") + "\n";
  }
  if (!text.trim()) throw new Error("No text found in this PDF. Scanned pages are not supported.");
  return text;
}
