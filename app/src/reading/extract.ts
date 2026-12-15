// Gets the text off a test's pages in the browser, with no API.
// - A PDF page that has a text layer (from a school portal, Word or Docs) is read directly by pdf.js.
// - A photo, or a PDF page that is only a picture (a scanner app), goes through Tesseract OCR.
// Both libraries load on first use, and Tesseract's files are served from /tesseract/ (copied
// there by scripts/copy-ocr-assets.mjs), so nothing is fetched from a CDN.
import type { PageText } from "./parse";

export type ReadProgress = { page: number; pages: number };
type OnProgress = (p: ReadProgress) => void;

/** Below this many characters a PDF page is treated as a scanned picture. */
const TEXT_LAYER_MIN = 40;
/** OCR works best at about 300 dpi: a letter page is about 2550 by 3300 px. */
const OCR_LONG_EDGE = 3000;
/** Words Tesseract is less sure of than this are dropped: mostly handwriting and smudges. */
const WORD_MIN_CONFIDENCE = 55;

type TesseractWorker = import("tesseract.js").Worker;
let worker: Promise<TesseractWorker> | null = null;

function ocrWorker(): Promise<TesseractWorker> {
  if (!worker) {
    worker = (async () => {
      const { createWorker, OEM } = await import("tesseract.js");
      const base = new URL(`${import.meta.env.BASE_URL}tesseract/`, location.href).href;
      const w = await createWorker("eng", OEM.LSTM_ONLY, {
        workerPath: `${base}worker.min.js`,
        corePath: base,
        langPath: base,
        gzip: true,
      });
      // Keep runs of spaces, so choices laid out in a row ("A) 12 g    B) 24 g") stay apart.
      await w.setParameters({ preserve_interword_spaces: "1" });
      return w;
    })();
    worker.catch(() => (worker = null));
  }
  return worker;
}

/** Stop the OCR worker and free its memory. Safe to call when none is running. */
export async function stopReading() {
  const w = worker;
  worker = null;
  if (w) await (await w.catch(() => null))?.terminate();
}

/**
 * Prepare a page image for OCR: scale it to about 300 dpi, whiten strongly coloured ink (most
 * pen marks and grading are red, blue or green, while tests are printed in black), then greyscale
 * and stretch the contrast so faint print reads.
 */
async function prepare(source: CanvasImageSource & { width: number; height: number }): Promise<HTMLCanvasElement> {
  const scale = Math.min(OCR_LONG_EDGE / Math.max(source.width, source.height), 3);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(source.width * scale);
  canvas.height = Math.round(source.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], g = px[i + 1], b = px[i + 2];
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    const y = chroma > 80 ? 255 : Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    px[i] = y;
    hist[y]++;
  }
  // Stretch between the 1st and 99th percentile.
  const total = px.length / 4;
  let lo = 0, hi = 255, acc = 0;
  for (let v = 0; v < 256; v++) if ((acc += hist[v]) >= total * 0.01) { lo = v; break; }
  acc = 0;
  for (let v = 255; v >= 0; v--) if ((acc += hist[v]) >= total * 0.01) { hi = v; break; }
  const span = Math.max(1, hi - lo);
  for (let i = 0; i < px.length; i += 4) {
    const v = Math.max(0, Math.min(255, Math.round(((px[i] - lo) * 255) / span)));
    px[i] = px[i + 1] = px[i + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** A line that starts with a question number or an answer letter: printed structure, never dropped. */
const STRUCTURE = /^[([]?(?:[A-Ea-e]|\d{1,3})\s*[.)\]:]/;
/** A structure line Tesseract is less sure of than this makes the page "shaky". */
const LINE_SHAKY = 70;

/** Tidy what Tesseract commonly gets wrong on printed tests. */
export function tidyOcrLine(line: string): string {
  return line
    .replace(/¢/g, " ") // a "g" or "c" after a number often comes back with a cent sign
    .replace(/^([([]?(?:[A-Ea-e]|\d{1,3})[.)\]])(?=[^\s.)\]])/, "$1 ") // "A.12.0" -> "A. 12.0"
    .replace(/ {2,}(?=\S)/g, (m) => (m.length >= 4 ? "    " : " "));
}

/** OCR one prepared page. Drops words Tesseract is unsure of (mostly handwriting), except on structure lines. */
async function ocrCanvas(canvas: HTMLCanvasElement, page_no: number): Promise<PageText> {
  const w = await ocrWorker();
  const { data } = await w.recognize(canvas, {}, { blocks: true, text: false });
  const paragraphs: string[] = [];
  let sum = 0, weight = 0, shaky = 0;
  for (const block of data.blocks ?? []) {
    for (const para of block.paragraphs) {
      const lines: string[] = [];
      for (const line of para.lines) {
        const all = line.words.filter((wd) => /[\p{L}\p{N}?=+\-−×÷%$°()]/u.test(wd.text));
        if (!all.length) continue;
        const structure = STRUCTURE.test(all[0].text) && all[0].confidence >= 10;
        const words = structure ? all.filter((wd) => wd.confidence >= 10) : all.filter((wd) => wd.confidence >= WORD_MIN_CONFIDENCE);
        if (!words.length) continue;
        // Most of the line was dropped: it was handwriting with a printed-looking blot. Skip it.
        if (!structure && words.length * 2 < all.length && words.length < 3) continue;
        if (structure && line.confidence < LINE_SHAKY) shaky++;
        let out = "";
        let prevRight = 0;
        const charW = Math.max(4, (line.bbox.y1 - line.bbox.y0) * 0.5);
        for (const wd of words) {
          if (out) out += wd.bbox.x0 - prevRight > charW * 3 ? "    " : " ";
          out += wd.text;
          prevRight = wd.bbox.x1;
          sum += wd.confidence * wd.text.length;
          weight += wd.text.length;
        }
        lines.push(tidyOcrLine(out));
      }
      if (lines.length) paragraphs.push(lines.join("\n"));
    }
  }
  return { page_no, text: paragraphs.join("\n\n"), confidence: weight ? sum / weight : 0, ocr: true, shaky };
}

/** Read photos of pages, one page per image. */
export async function readImages(images: Blob[], onProgress?: OnProgress): Promise<PageText[]> {
  const out: PageText[] = [];
  for (let i = 0; i < images.length; i++) {
    onProgress?.({ page: i + 1, pages: images.length });
    const bmp = await createImageBitmap(images[i]);
    try {
      out.push(await ocrCanvas(await prepare(bmp), i + 1));
    } finally {
      bmp.close();
    }
  }
  return out;
}

type PdfItem = { str: string; transform: number[]; width: number; height: number };

/** pdf.js returns text in fragments; rebuild lines from their positions, top to bottom, left to right. */
export function linesFromItems(items: PdfItem[]): string {
  const parts = items.filter((it) => it.str.trim()).map((it) => ({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: Math.abs(it.height || it.transform[3]) || 10 }));
  parts.sort((a, b) => b.y - a.y || a.x - b.x);
  const rows: (typeof parts)[] = [];
  for (const p of parts) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - p.y) <= Math.max(2, row[0].h * 0.4)) row.push(p);
    else rows.push([p]);
  }
  const lines: string[] = [];
  let prevY: number | null = null, prevH = 10;
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    let line = "";
    let right = 0;
    for (const p of row) {
      if (line) {
        const gap = p.x - right;
        if (gap > p.h * 1.5) line += "    ";
        else if (gap > p.h * 0.15 && !line.endsWith(" ") && !p.str.startsWith(" ")) line += " ";
      }
      line += p.str;
      right = p.x + p.w;
    }
    // A tall vertical gap is a paragraph break.
    if (prevY != null && prevY - row[0].y > prevH * 2.2) lines.push("");
    lines.push(line.replace(/ {5,}/g, "    ").trimEnd());
    prevY = row[0].y;
    prevH = row[0].h;
  }
  return lines.join("\n");
}

/** Read a PDF: the text layer where there is one, OCR for pages that are only pictures. */
export async function readPdf(file: Blob, onProgress?: OnProgress): Promise<PageText[]> {
  const pdfjs = await import("pdfjs-dist");
  const { default: workerSrc } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const doc = await task.promise;
  const out: PageText[] = [];
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      onProgress?.({ page: n, pages: doc.numPages });
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const text = linesFromItems(content.items.filter((it) => "str" in it) as PdfItem[]);
      if (text.replace(/\s/g, "").length >= TEXT_LAYER_MIN) {
        out.push({ page_no: n, text, confidence: 100, ocr: false });
      } else {
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(4, OCR_LONG_EDGE / Math.max(base.width, base.height)) });
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await page.render({ canvas, viewport }).promise;
        out.push(await ocrCanvas(await prepare(canvas), n));
      }
      page.cleanup();
    }
  } finally {
    await task.destroy();
  }
  return out;
}
