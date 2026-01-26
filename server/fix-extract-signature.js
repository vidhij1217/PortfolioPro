const fs = require('fs');

// Read the current file
let content = fs.readFileSync('extractText.cjs', 'utf8');

// Find the function signature and fix it
const lines = content.split('\n');
let inFunction = false;
let functionStart = -1;

for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('async function extractTextFromFile')) {
    functionStart = i;
    break;
  }
}

if (functionStart !== -1) {
  // Replace the function signature line
  lines[functionStart] = 'async function extractTextFromFile(filepath, originalname, mimetype) {';
  
  // Now we need to parse mimetype and originalname to get fileType
  // Find where fileType is determined and fix it
  for (let i = functionStart + 1; i < lines.length; i++) {
    if (lines[i].includes('let fileType')) {
      // Replace the fileType detection logic
      lines[i] = '  // Determine file type from mimetype OR filename';
      lines.splice(i + 1, 0, '  let fileType = \'unknown\';');
      lines.splice(i + 2, 0, '  ');
      lines.splice(i + 3, 0, '  // First try mimetype');
      lines.splice(i + 4, 0, '  if (mimetype) {');
      lines.splice(i + 5, 0, '    if (mimetype.includes(\'pdf\')) {');
      lines.splice(i + 6, 0, '      fileType = \'pdf\';');
      lines.splice(i + 7, 0, '    } else if (mimetype.includes(\'word\') || mimetype.includes(\'document\')) {');
      lines.splice(i + 8, 0, '      fileType = \'docx\';');
      lines.splice(i + 9, 0, '    } else if (mimetype.includes(\'text\')) {');
      lines.splice(i + 10, 0, '      fileType = \'txt\';');
      lines.splice(i + 11, 0, '    }');
      lines.splice(i + 12, 0, '  }');
      lines.splice(i + 13, 0, '  ');
      lines.splice(i + 14, 0, '  // If still unknown, try file extension');
      lines.splice(i + 15, 0, '  if (fileType === \'unknown\' && originalname) {');
      lines.splice(i + 16, 0, '    const ext = path.extname(originalname).toLowerCase();');
      lines.splice(i + 17, 0, '    if (ext === \'.pdf\') {');
      lines.splice(i + 18, 0, '      fileType = \'pdf\';');
      lines.splice(i + 19, 0, '    } else if (ext === \'.docx\' || ext === \'.doc\') {');
      lines.splice(i + 20, 0, '      fileType = \'docx\';');
      lines.splice(i + 21, 0, '    } else if (ext === \'.txt\') {');
      lines.splice(i + 22, 0, '      fileType = \'txt\';');
      lines.splice(i + 23, 0, '    }');
      lines.splice(i + 24, 0, '  }');
      lines.splice(i + 25, 0, '  ');
      lines.splice(i + 26, 0, '  console.log(`[EXTRACT] Detected type: ${fileType}`);');
      break;
    }
  }
  
  // Write back
  fs.writeFileSync('extractText.cjs', lines.join('\n'));
  console.log('✅ Fixed function signature in extractText.cjs');
} else {
  console.log('❌ Could not find function in extractText.cjs');
}
