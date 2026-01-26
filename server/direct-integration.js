const fs = require('fs');
const path = require('path');

console.log('Direct integration of AI system...');

const filePath = path.join(__dirname, 'index.cjs');
const content = fs.readFileSync(filePath, 'utf8');

// Split by lines
const lines = content.split('\n');
const newLines = [];
let addedImports = false;
let addedEndpoints = false;

for (let i = 0; i < lines.length; i++) {
  newLines.push(lines[i]);
  
  // Add imports after geminiAts line
  if (lines[i].includes('const geminiAts = require("./ats-gemini.cjs");') && !addedImports) {
    newLines.push('');
    newLines.push('// Import 3-tier AI system');
    newLines.push('const AIOrchestrator = require(\'./ai-system/orchestrator.cjs\');');
    newLines.push('const aiOrchestrator = new AIOrchestrator({');
    newLines.push('  enableCloudAI: false,  // Disable until we have API keys');
    newLines.push('  enableLocalAI: true,');
    newLines.push('  enableRulesATS: true');
    newLines.push('});');
    newLines.push('const logger = require(\'./ai-system/utils/logger.cjs\');');
    addedImports = true;
  }
  
  // Add new endpoints before /api/ats-check
  if (lines[i].includes('app.post("/api/ats-check", upload.single("resume"), async (req, res) => {') && !addedEndpoints) {
    // Remove the line we just added
    newLines.pop();
    
    // Insert new endpoints
    newLines.push('');
    newLines.push('// ============================================');
    newLines.push('// NEW: AI-POWERED ANALYSIS (3-Tier System)');
    newLines.push('// ============================================');
    newLines.push('');
    newLines.push('// AI system health check endpoint');
    newLines.push('app.get("/api/ai-health", async (req, res) => {');
    newLines.push('  try {');
    newLines.push('    const health = await aiOrchestrator.checkHealth();');
    newLines.push('    res.json({ ');
    newLines.push('      success: true, ');
    newLines.push('      health, ');
    newLines.push('      status: aiOrchestrator.getStatus(),');
    newLines.push('      timestamp: new Date().toISOString()');
    newLines.push('    });');
    newLines.push('  } catch (error) {');
    newLines.push('    res.status(500).json({ ');
    newLines.push('      success: false, ');
    newLines.push('      error: error.message,');
    newLines.push('      fallback: \'Rules-based ATS is still available\'');
    newLines.push('    });');
    newLines.push('  }');
    newLines.push('});');
    newLines.push('');
    newLines.push('// AI-powered resume analysis (3-tier: Cloud -> Local -> Rules)');
    newLines.push('app.post("/api/ai-ats-check", upload.single("resume"), async (req, res) => {');
    newLines.push('  console.log("AI analysis requested for:", req.file?.originalname);');
    newLines.push('  ');
    newLines.push('  try {');
    newLines.push('    const jd = req.body.jobDescription || "";');
    newLines.push('    if (!req.file) return res.status(400).json({ error: "No file uploaded" });');
    newLines.push('');
    newLines.push('    let txt;');
    newLines.push('    try {');
    newLines.push('      txt = await extractTextFromFileNew(req.file.path, req.file.originalname, req.file.mimetype);');
    newLines.push('      console.log("Text extraction successful:", txt.length, "chars");');
    newLines.push('    } catch (extractError) {');
    newLines.push('      console.error("Extraction failed:", extractError.message);');
    newLines.push('      return res.status(400).json({ ');
    newLines.push('        error: "Text extraction failed",');
    newLines.push('        message: extractError.message,');
    newLines.push('        suggestion: "Try converting to TXT or DOCX format"');
    newLines.push('      });');
    newLines.push('    }');
    newLines.push('');
    newLines.push('    // Use 3-tier AI system for analysis');
    newLines.push('    console.log("Starting 3-tier AI analysis...");');
    newLines.push('    const aiResult = await aiOrchestrator.analyzeResume(txt, jd, {');
    newLines.push('      detailed: true,');
    newLines.push('      includeSuggestions: true');
    newLines.push('    });');
    newLines.push('');
    newLines.push('    // Clean up file');
    newLines.push('    await fs.unlink(req.file.path).catch(() => {});');
    newLines.push('    console.log("File cleaned up");');
    newLines.push('');
    newLines.push('    return res.json({ ');
    newLines.push('      success: true,');
    newLines.push('      result: aiResult,');
    newLines.push('      analysis_source: aiResult.metadata?.usedTier || \'unknown\',');
    newLines.push('      message: "Analysis completed using " + (aiResult.metadata?.usedTier || \'unknown\') + " tier"');
    newLines.push('    });');
    newLines.push('  } catch (err) {');
    newLines.push('    console.error("AI analysis error:", err);');
    newLines.push('    return res.status(500).json({ ');
    newLines.push('      success: false,');
    newLines.push('      error: err.message,');
    newLines.push('      fallback: "Try the /api/ats-check endpoint for rules-based analysis"');
    newLines.push('    });');
    newLines.push('  }');
    newLines.push('});');
    newLines.push('');
    newLines.push('// ============================================');
    newLines.push('// ORIGINAL: Rules-based ATS (Backward Compatible)');
    newLines.push('// ============================================');
    newLines.push('');
    newLines.push('app.post("/api/ats-check", upload.single("resume"), async (req, res) => {');
    
    addedEndpoints = true;
  }
  
  // Update server startup message
  if (lines[i].includes('console.log(`🔥 Server running at http://localhost:${PORT}`);')) {
    newLines.pop(); // Remove old line
    newLines.push('  console.log(`🔥 Server running at http://localhost:${PORT} with 3-tier AI system`);');
    newLines.push('  console.log(`AI Health: http://localhost:${PORT}/api/ai-health`);');
    newLines.push('  console.log(`AI Analysis: POST http://localhost:${PORT}/api/ai-ats-check`);');
    newLines.push('  console.log(`Legacy ATS: POST http://localhost:${PORT}/api/ats-check`);');
  }
}

// Write back
fs.writeFileSync(filePath, newLines.join('\n'));
console.log('✅ Direct integration complete!');
console.log('\nNew endpoints added:');
console.log('  • GET /api/ai-health');
console.log('  • POST /api/ai-ats-check');
console.log('\nStart the server with: node index.cjs');
