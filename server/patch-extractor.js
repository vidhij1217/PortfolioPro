const fs = require('fs');
const p = 'index.cjs';
const bak = p + '.bak2';
fs.copyFileSync(p, bak);
let s = fs.readFileSync(p, 'utf8');

const startToken = 'async function extractTextFromFile(';
const endToken = '\n\nfunction normalize';

const i1 = s.indexOf(startToken);
const i2 = s.indexOf(endToken, i1);
if (i1 === -1 || i2 === -1) {
  console.error('Could not find extractor block boundaries; aborting. i1,i2=', i1, i2);
  process.exit(2);
}

const before = s.slice(0, i1);
const after = s.slice(i2); // keeps the '\n\nfunction normalize' and the rest

const replacement = `async function extractTextFromFile(filepath, originalname, mimetype) {
  // Delegate to external OCR-enabled extractor
  return extractTextFromFileNew(filepath, originalname, mimetype);
}

`;

const newContents = before + replacement + after;
fs.writeFileSync(p, newContents, 'utf8');
console.log('Patched index.cjs (backup at ' + bak + ')');
