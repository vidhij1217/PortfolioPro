/*
  server/extractText.cjs
  Robust extractor with native CLI OCR fallback (pdftoppm + tesseract + libreoffice)
*/

const fs = require('fs/promises');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');
const pdfParseLib = require('pdf-parse');
const mammoth = require('mammoth');

const pdfParse = pdfParseLib && (pdfParseLib.default || pdfParseLib);

function execFileP(cmd, args = [], opts = {}) {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, opts, (err, stdout, stderr) => {
      if (err) {
        err.stdout = stdout;
        err.stderr = stderr;
        return reject(err);
      }
      resolve({ stdout: stdout || '', stderr: stderr || '' });
    });
  });
}

async function exists(p) {
  try { await fs.stat(p); return true; } catch { return false; }
}

// convert pdf -> png (first maxPages pages) using pdftoppm
async function runPdftoppmToPng(pdfPath, outPrefix, maxPages = 2) {
  // Ensure pdftoppm exists
  // pdftoppm -png -f 1 -l {maxPages} input.pdf outprefix
  await execFileP('pdftoppm', ['-png', '-f', '1', '-l', String(maxPages), pdfPath, outPrefix], { timeout: 120000 });
  const produced = [];
  for (let i = 1; i <= maxPages; i++) {
    const candidate = `${outPrefix}-${i}.png`;
    if (await exists(candidate)) produced.push(candidate);
  }
  return produced;
}

// convert docx -> pdf using libreoffice headless
async function convertDocxToPdf(docxPath, outDir) {
  await execFileP('soffice', ['--headless', '--convert-to', 'pdf', '--outdir', outDir, docxPath], { timeout: 120000 });
  const basename = path.basename(docxPath, path.extname(docxPath));
  return path.join(outDir, `${basename}.pdf`);
}

// OCR via native tesseract CLI: tesseract image.png stdout -l eng
async function ocrImagesToText(imagePaths) {
  let combined = '';
  for (const img of imagePaths) {
    try {
      const { stdout } = await execFileP('tesseract', [img, 'stdout', '-l', 'eng'], { timeout: 120000 });
      combined += '\n' + (stdout || '');
    } catch (err) {
      console.warn('OCR CLI error for', img, err && (err.message || err.stderr || err.stdout) ? (err.message || err.stderr || err.stdout) : err);
    }
  }
  return combined;
}

function normalizeText(s) {
  return (s || '').replace(/\r/g, ' ').replace(/\n+/g, '\n').trim();
}

const MIN_CHARS = 50; // threshold to accept text

async function extractTextFromFile(filepath, originalname = '', mimetype = '') {
  const buf = await fs.readFile(filepath);

  // Primary extraction
  let extracted = '';
  try {
    if ((originalname || '').toLowerCase().endsWith('.pdf') || mimetype === 'application/pdf') {
      if (typeof pdfParse === 'function') {
        const r = await pdfParse(buf);
        extracted = r && r.text ? r.text : '';
      } else {
        console.warn('pdf-parse is not a function; skipping pdf-parse primary step');
        extracted = '';
      }
    } else if ((originalname || '').toLowerCase().endsWith('.docx') || (mimetype || '').includes('wordprocessingml') || (originalname || '').toLowerCase().endsWith('.doc')) {
      try {
        const r = await mammoth.extractRawText({ buffer: buf });
        extracted = r && r.value ? r.value : '';
      } catch (e) {
        console.warn('mammoth error:', e && e.message ? e.message : e);
        extracted = '';
      }
    } else {
      extracted = buf.toString('utf8');
    }
  } catch (e) {
    console.warn('Primary extraction error:', e && e.message ? e.message : e);
    extracted = '';
  }

  extracted = normalizeText(extracted);
  if (extracted.length >= MIN_CHARS) {
    return extracted;
  }

  // OCR fallback
  console.log('OCR fallback: extracted chars=', extracted.length, '-- attempting OCR');

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ocr-'));
  const outPrefix = path.join(tmpDir, 'page');
  const imageFiles = [];

  try {
    if ((originalname || '').toLowerCase().endsWith('.pdf') || mimetype === 'application/pdf') {
      try {
        const produced = await runPdftoppmToPng(filepath, outPrefix, 2);
        imageFiles.push(...produced);
      } catch (err) {
        console.warn('pdftoppm failed:', err && (err.message || err.stderr || err.stdout) ? (err.message || err.stderr || err.stdout) : err);
      }
    } else if ((originalname || '').toLowerCase().endsWith('.docx') || (originalname || '').toLowerCase().endsWith('.doc') || (mimetype || '').includes('wordprocessingml')) {
      try {
        const pdfOut = await convertDocxToPdf(filepath, tmpDir);
        if (await exists(pdfOut)) {
          const produced = await runPdftoppmToPng(pdfOut, outPrefix, 2);
          imageFiles.push(...produced);
        }
      } catch (err) {
        console.warn('docx->pdf conversion failed:', err && (err.message || err.stderr || err.stdout) ? (err.message || err.stderr || err.stdout) : err);
      }
    } else {
      // if the uploaded file is an image already
      if (/\.(png|jpe?g|bmp|tiff)$/i.test(originalname || '')) {
        imageFiles.push(filepath);
      }
    }

    if (imageFiles.length === 0) {
      console.warn('No images produced for OCR fallback');
      return extracted; // likely empty
    }

    const ocrText = await ocrImagesToText(imageFiles);
    const finalText = normalizeText(ocrText);

    if (finalText.length >= MIN_CHARS) {
      return finalText;
    } else {
      console.warn('OCR produced insufficient text:', finalText.length);
      return (extracted || finalText);
    }
  } finally {
    // cleanup tmp dir
    try {
      const files = await fs.readdir(tmpDir).catch(()=>[]);
      for (const f of files) {
        const p = path.join(tmpDir, f);
        await fs.unlink(p).catch(()=>{});
      }
      await fs.rmdir(tmpDir).catch(()=>{});
    } catch (e) {}
  }
}

module.exports = { extractTextFromFile };
