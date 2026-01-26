const fs = require('fs');
const path = require('path');

console.log('🔧 Fixing extraction in ollama-ats.cjs...\n');

const ollamaAtsFile = path.join(__dirname, 'ollama-ats.cjs');
if (!fs.existsSync(ollamaAtsFile)) {
  console.log('❌ ollama-ats.cjs not found');
  process.exit(1);
}

let content = fs.readFileSync(ollamaAtsFile, 'utf8');

// Find the extractTextFromFile function in ollama-ats.cjs
// Look for function definition
const functionStart = content.indexOf('async function extractTextFromFile');
if (functionStart === -1) {
  console.log('❌ Could not find extractTextFromFile function');
  
  // Check if it's using a different function name
  if (content.includes('extractText')) {
    console.log('⚠️  Found extractText but not extractTextFromFile');
    // Let's add the proper extraction
    const importPoint = content.indexOf("const mammoth = require('mammoth');");
    if (importPoint !== -1) {
      const newImport = `
// Use the fixed extraction from our main system
const { extractTextFromFile: extractTextFromFileNew } = require('./extractText.cjs');
`;
      content = content.substring(0, importPoint + "const mammoth = require('mammoth');".length) + 
                newImport + 
                content.substring(importPoint + "const mammoth = require('mammoth');".length);
      
      console.log('✅ Added import for fixed extraction');
    }
  }
} else {
  console.log('✅ Found extractTextFromFile function');
  
  // Find where it ends
  let braceCount = 0;
  let functionEnd = -1;
  for (let i = functionStart; i < content.length; i++) {
    if (content[i] === '{') braceCount++;
    if (content[i] === '}') {
      braceCount--;
      if (braceCount === 0) {
        functionEnd = i + 1;
        break;
      }
    }
  }
  
  if (functionEnd > functionStart) {
    console.log('Replacing old extraction function with our fixed version...');
    
    // Replace with simple call to our fixed extractor
    const beforeFunction = content.substring(0, functionStart);
    const afterFunction = content.substring(functionEnd);
    
    // Add import if not already there
    if (!content.includes('require(\'./extractText.cjs\')')) {
      const importPoint = beforeFunction.indexOf("const mammoth = require('mammoth');");
      if (importPoint !== -1) {
        const newBefore = beforeFunction.substring(0, importPoint + "const mammoth = require('mammoth');".length) +
                         "\nconst { extractTextFromFile: extractTextFromFileNew } = require('./extractText.cjs');" +
                         beforeFunction.substring(importPoint + "const mammoth = require('mammoth');".length);
        content = newBefore + afterFunction;
      }
    }
    
    // Now update the route to use the new extraction
    const routePattern = /router\.post\("\/"[^}]*?\}/gs;
    const routeMatch = content.match(routePattern);
    
    if (routeMatch) {
      console.log('Found route, updating extraction call...');
      
      // Replace the old extraction call
      const updatedRoute = routeMatch[0].replace(
        /const text = await extractTextFromFile\([^;]*\);/,
        `// Use the fixed extraction system
    let text;
    try {
      text = await extractTextFromFileNew(file.path, file.originalname, file.mimetype);
      console.log("Extraction successful:", text.length, "characters");
    } catch (extractError) {
      console.error("Extraction failed:", extractError.message);
      return res.status(400).json({ 
        success: false, 
        error: "Text extraction failed",
        message: extractError.message,
        suggestion: "Try converting to DOCX or TXT format"
      });
    }
    
    if (!text || text.trim().length < 50) {
      return res.status(400).json({ 
        success: false, 
        error: "Could not extract sufficient text from resume",
        message: "Only extracted " + (text?.length || 0) + " characters",
        suggestion: "The file may be scanned, corrupted, or empty"
      });
    }`
      );
      
      content = content.replace(routePattern, updatedRoute);
      console.log('✅ Updated route with fixed extraction');
    }
  }
}

// Write back
fs.writeFileSync(ollamaAtsFile, content);
console.log('\n✅ ollama-ats.cjs updated with fixed extraction!');
