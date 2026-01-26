const fs = require('fs');
const path = require('path');

console.log('🔧 Integrating AI system into YOUR index.cjs...\n');

const indexPath = path.join(__dirname, 'index.cjs');
let content = fs.readFileSync(indexPath, 'utf8');

// 1. Add AI imports after the geminiAts import
const geminiImportLine = 'const geminiAts = require("./ats-gemini.cjs");';
if (content.includes(geminiImportLine) && !content.includes('AIOrchestrator')) {
  const aiImports = `
// Import 3-tier AI system
const AIOrchestrator = require('./ai-system/orchestrator.cjs');
const aiOrchestrator = new AIOrchestrator({
  enableCloudAI: false,  // Disable until we have API keys
  enableLocalAI: true,
  enableRulesATS: true
});
const logger = require('./ai-system/utils/logger.cjs');
`;
  
  content = content.replace(
    geminiImportLine,
    `${geminiImportLine}${aiImports}`
  );
  console.log('✅ Added AI system imports');
}

// 2. Find the current /api/ats-check endpoint
const atsCheckRegex = /app\.post\("\/api\/ats-check", upload\.single\("resume"\), async \(req, res\) => \{/g;
const atsCheckMatch = atsCheckRegex.exec(content);

if (atsCheckMatch) {
  const startIndex = atsCheckMatch.index;
  
  // Find the matching closing brace
  let braceCount = 0;
  let endIndex = -1;
  
  for (let i = startIndex; i < content.length; i++) {
    if (content[i] === '{') braceCount++;
    if (content[i] === '}') {
      braceCount--;
      if (braceCount === 0) {
        endIndex = i + 1;
        break;
      }
    }
  }
  
  if (endIndex > startIndex) {
    // Extract current endpoint
    const currentEndpoint = content.substring(startIndex, endIndex);
    
    // Create new AI endpoints to add BEFORE the current one
    const newEndpoints = `

// =============================================
// 🔥 NEW: AI-POWERED ANALYSIS (3-Tier System)
// =============================================

// AI system health check endpoint
app.get("/api/ai-health", async (req, res) => {
  try {
    const health = await aiOrchestrator.checkHealth();
    res.json({ 
      success: true, 
      health, 
      status: aiOrchestrator.getStatus(),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message,
      fallback: 'Rules-based ATS is still available'
    });
  }
});

// AI-powered resume analysis (3-tier: Cloud → Local → Rules)
app.post("/api/ai-ats-check", upload.single("resume"), async (req, res) => {
  console.log("🧠 AI analysis requested for:", req.file?.originalname);
  
  try {
    const jd = req.body.jobDescription || "";
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    let txt;
    try {
      txt = await extractTextFromFileNew(req.file.path, req.file.originalname, req.file.mimetype);
      console.log("✅ Text extraction successful:", txt.length, "chars");
    } catch (extractError) {
      console.error("❌ Extraction failed:", extractError.message);
      return res.status(400).json({ 
        error: "Text extraction failed",
        message: extractError.message,
        suggestion: "Try converting to TXT or DOCX format"
      });
    }

    // Use 3-tier AI system for analysis
    console.log("🤖 Starting 3-tier AI analysis...");
    const aiResult = await aiOrchestrator.analyzeResume(txt, jd, {
      detailed: true,
      includeSuggestions: true
    });

    // Clean up file
    await fs.unlink(req.file.path).catch(() => {});
    console.log("🗑️  File cleaned up");

    return res.json({ 
      success: true,
      result: aiResult,
      analysis_source: aiResult.metadata?.usedTier || 'unknown',
      message: `Analysis completed using ${aiResult.metadata?.usedTier || 'unknown'} tier`
    });
  } catch (err) {
    console.error("💥 AI analysis error:", err);
    return res.status(500).json({ 
      success: false,
      error: err.message,
      fallback: "Try the /api/ats-check endpoint for rules-based analysis"
    });
  }
});

// =============================================
// 📋 ORIGINAL: Rules-based ATS (Backward Compatible)
// =============================================
`;
    
    // Insert new endpoints before the old one
    const beforeOldEndpoint = content.substring(0, startIndex);
    const afterOldEndpoint = content.substring(startIndex);
    
    content = beforeOldEndpoint + newEndpoints + afterOldEndpoint;
    
    console.log('✅ Added new AI endpoints');
    
    // Also update the old endpoint to include analysis_source
    content = content.replace(
      'return res.json({ result });',
      'return res.json({ \n      result,\n      analysis_source: "legacy_rules",\n      message: "Using rules-based ATS (original system)"\n    });'
    );
  }
}

// 3. Update server startup message
if (content.includes('console.log(`🔥 Server running at http://localhost:${PORT}`);')) {
  const newStartupMessage = `console.log(\`🔥 Server running at http://localhost:\${PORT} with 3-tier AI system\`);
  console.log(\`🧠 AI Health: http://localhost:\${PORT}/api/ai-health\`);
  console.log(\`🤖 AI Analysis: POST http://localhost:\${PORT}/api/ai-ats-check\`);
  console.log(\`📋 Legacy ATS: POST http://localhost:\${PORT}/api/ats-check\`);`;
  
  content = content.replace(
    'console.log(`🔥 Server running at http://localhost:${PORT}`);',
    newStartupMessage
  );
  console.log('✅ Updated startup messages');
}

// Write back
fs.writeFileSync(indexPath, content);
console.log('\n🎉 AI system integration COMPLETE!');
console.log('\n📋 NEW ENDPOINTS:');
console.log('   GET  /api/ai-health      - Check AI system status');
console.log('   POST /api/ai-ats-check   - AI-powered analysis (3-tier)');
console.log('\n📋 EXISTING ENDPOINTS:');
console.log('   POST /api/ats-check      - Original rules-based ATS');
console.log('   GET  /api/test           - Test endpoint');
console.log('   GET  /api/ollama-health  - Ollama health check');
