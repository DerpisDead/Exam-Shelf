// Copies Tesseract's worker, its WebAssembly cores and the English model into public/tesseract/,
// so the app serves them itself and the browser never fetches OCR files from a CDN.
// Runs after `npm install`. The output is generated, so it is git-ignored.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const app = join(dirname(fileURLToPath(import.meta.url)), "..");
const mod = (p) => join(app, "node_modules", p);
const out = join(app, "public", "tesseract");
mkdirSync(out, { recursive: true });

const files = [
  [mod("tesseract.js/dist/worker.min.js"), "worker.min.js"],
  // LSTM-only cores: the app always runs OEM.LSTM_ONLY. Tesseract picks one by the browser's SIMD support.
  ...["tesseract-core-lstm", "tesseract-core-simd-lstm", "tesseract-core-relaxedsimd-lstm"].map((n) => [mod(`tesseract.js-core/${n}.wasm.js`), `${n}.wasm.js`]),
  // The "best_int" English model: smaller than the default (2.9 MB) and the one LSTM-only expects.
  [mod("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz"), "eng.traineddata.gz"],
];
for (const [from, to] of files) {
  if (!existsSync(from)) {
    console.error(`copy-ocr-assets: missing ${from}. Run npm install in app/.`);
    process.exit(1);
  }
  copyFileSync(from, join(out, to));
}
console.log(`copy-ocr-assets: ${files.length} files in public/tesseract/`);
