const fs = require('fs');
const path = require('path');

console.log('🔧 Fixing duplicate imports in index.cjs...\n');

const filePath = path.join(__dirname, 'index.cjs');
let content = fs.readFileSync(filePath, 'utf8');

// Split into lines
const lines = content.split('\n');
const newLines = [];
let inFirstAIImport = false;
let foundFirstAIImport = false;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  
  // Skip the second AIOrchestrator import (lines 20-26)
  if (line.includes('const AIOrchestrator = require') && foundFirstAIImport) {
    console.log(`Skipping duplicate at line ${i+1}: ${line}`);
    // Also skip the next 5 lines (the entire duplicate block)
    inFirstAIImport = true;
    continue;
  }
  
  if (line.includes('const AIOrchestrator = require') && !foundFirstAIImport) {
    console.log(`Keeping first import at line ${i+1}`);
    foundFirstAIImport = true;
    newLines.push(line);
    continue;
  }
  
  // Skip lines that are part of the duplicate block
  if (inFirstAIImport) {
    if (line.includes('const logger = require') && line.includes('ai-system/utils/logger.cjs')) {
      console.log(`Skipping duplicate logger at line ${i+1}`);
      inFirstAIImport = false; // This is the end of the duplicate block
      continue;
    }
    // Skip other lines in the duplicate block
    console.log(`Skipping line ${i+1} in duplicate block`);
    continue;
  }
  
  // Keep all other lines
  newLines.push(line);
}

// Write back
fs.writeFileSync(filePath, newLines.join('\n'));

console.log('\n✅ Fixed duplicate imports!');
console.log('\nVerifying fix...');

// Verify
const fixedContent = fs.readFileSync(filePath, 'utf8');
const aiCount = (fixedContent.match(/AIOrchestrator/g) || []).length;
const loggerCount = (fixedContent.match(/require.*ai-system\/utils\/logger\.cjs/g) || []).length;

console.log(`AIOrchestrator references: ${aiCount} (should be 2: declaration and instance)`);
console.log(`Logger imports: ${loggerCount} (should be 1)`);

if (aiCount <= 2 && loggerCount === 1) {
  console.log('✅ Fix successful!');
} else {
  console.log('⚠️ Still have issues, showing relevant lines:');
  const fixedLines = fixedContent.split('\n');
  fixedLines.forEach((line, idx) => {
    if (line.includes('AIOrchestrator') || line.includes('ai-system')) {
      console.log(`Line ${idx+1}: ${line.trim()}`);
    }
  });
}
