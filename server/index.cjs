const askOllama = require('./ask-ollama.cjs');
const aiHealth = require('./ai-health.cjs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });


const supabaseUpload = require('./supabase-upload.cjs'); 
const { extractTextFromFile: extractTextFromFileNew } = require("./extractText.cjs");
const geminiAts = require("./ats-gemini.cjs");

// Import 3-tier AI system
const AIOrchestrator = require('./ai-system/orchestrator.cjs');
const aiOrchestrator = new AIOrchestrator({
  enableCloudAI: true,   // Enabled with Groq API key
  enableLocalAI: true,
  enableRulesATS: true
});
const logger = require('./ai-system/utils/logger.cjs');
// Import 3-tier AI system

const ollamaAts = require("./ollama-ats.cjs");

console.log('Ollama module loaded successfully');

const express = require("express");
const multer = require("multer");
const fs = require("fs/promises");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const stringSimilarity = require("string-similarity");

const upload = multer({ dest: "uploads/" });
const cors = require('cors');
const app = express();

/* ------------------------------------------------------------------
   ✅ FIXED CORS — NOW ALLOWS 5173 AND 5174 (your frontend ports)
------------------------------------------------------------------- */

const defaultOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:5174"
];

const envOrigins = process.env.CORS_ORIGINS 
  ? process.env.CORS_ORIGINS.split(",").map(o => o.trim()).filter(Boolean)
  : [];

const allowedOrigins = [...new Set([...defaultOrigins, ...envOrigins])];

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);
      
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      
      console.warn(`CORS blocked origin: ${origin}. Allowed:`, allowedOrigins);
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    methods: ["GET", "POST"],
    credentials: true
  })
);

/* ------------------------------------------------------------------ */

app.use(express.json());
app.use(express.static('.'));

// API Routes
//app.use('/api', aiHealth);
app.use('/api', supabaseUpload);
app.use('/api', ollamaAts);
app.use('/api', askOllama);

console.log('Ollama routes loaded:', ollamaAts ? 'Yes' : 'No');

/* ------------------------------------------------------------------ */
/* ---------------------  ATS RESUME CHECK LOGIC  -------------------- */
/* ------------------------------------------------------------------ */

async function extractTextFromFile(filepath, originalname, mimetype) {
  // Delegate to external OCR-enabled extractor
  return extractTextFromFileNew(filepath, originalname, mimetype);
}



function normalize(text) {
  return (text || "")
    .replace(/\r/g, " ")
    .replace(/\n+/g, "\n")
    .trim();
}

function scoreResume(resumeText, jobDesc) {
  const resume = normalize(resumeText).toLowerCase();
  const job = normalize(jobDesc).toLowerCase();

  const jdTokens = Array.from(
    new Set(
      job.replace(/[^\w\s-]/g, " ")
        .split(/\s+/)
        .filter((t) => t.length > 3)
    )
  );

  const parts = job.split(/\s+/).filter(Boolean);
  const jdPhrases = [];
  for (let i = 0; i < parts.length - 1; i++) {
    const a = parts[i].replace(/[^\w]/g, "");
    const b = parts[i + 1].replace(/[^\w]/g, "");
    if (a.length > 2 && b.length > 2) jdPhrases.push(`${a} ${b}`);
  }

  const candidates = jdTokens.concat(jdPhrases).slice(0, 40);

  let matches = [];
  for (const token of candidates) {
    const sections = resume.split(/\s{1,4}/).filter(Boolean);
    const best = stringSimilarity.findBestMatch(token, sections);
    const score = best.bestMatch.rating;
    if (score > 0.55) matches.push({ token, score });
  }

  const keyword_match_pct = Math.round(
    (matches.length / Math.max(1, candidates.length)) * 100
  );

  const sectionHeadings = [
    "experience", "education", "skills", "projects",
    "summary", "certifications", "contact",
  ];
  let sectionsFound = 0;
  for (const h of sectionHeadings) if (resume.includes(h)) sectionsFound++;
  const sections_pct = Math.round(
    (sectionsFound / sectionHeadings.length) * 100
  );

  const years = resume.match(/(19|20)\d{2}/g) || [];
  const yearCount = new Set(years).size;

  let relevance_raw =
    keyword_match_pct * 0.7 + Math.min(yearCount * 3, 20) * 0.3;
  const relevance_pct = Math.round(Math.min(100, relevance_raw));

  const sentences = resume.split(/[.?!]\s+/).filter(Boolean);
  const avgSentenceLen = sentences.length
    ? Math.round(resume.split(/\s+/).length / sentences.length)
    : 0;

  let readability_pct = 100 - Math.max(0, Math.abs(avgSentenceLen - 15) * 4);
  const totalWords = resume.split(/\s+/).filter(Boolean).length;
  if (totalWords > 1200)
    readability_pct -= Math.min(
      40,
      Math.round((totalWords - 1200) / 50)
    );
  readability_pct = Math.max(
    0,
    Math.min(100, Math.round(readability_pct))
  );

  const keyword_gaps = candidates
    .filter((tok) => !matches.find((m) => m.token === tok))
    .slice(0, 20);

  const highlights = matches
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((m) => m.token);

  const issues = [];
  if (!resume.includes("@") || !resume.includes("."))
    issues.push("Missing or unclear contact email");
  if (sectionsFound < 2) issues.push("Resume missing clear sections");
  if (totalWords < 200) issues.push("Resume too short");
  if (totalWords > 2500) issues.push("Resume too long (aim for 1–2 pages)");
  if (avgSentenceLen > 30)
    issues.push("Sentences too long — use bullet points");

  const breakdown = {
    keyword_match: keyword_match_pct,
    sections_format: sections_pct,
    relevance: relevance_pct,
    readability: readability_pct,
  };

  const score = Math.round(
    breakdown.keyword_match * 0.4 +
      breakdown.sections_format * 0.2 +
      breakdown.relevance * 0.3 +
      breakdown.readability * 0.1
  );

  const suggested_edits = [];
  if (keyword_gaps.length)
    suggested_edits.push(
      `Add keywords: ${keyword_gaps.slice(0, 6).join(", ")}`
    );
  if (sectionsFound < 3)
    suggested_edits.push(
      "Add Experience, Education, Skills, Projects sections"
    );
  if (avgSentenceLen > 22)
    suggested_edits.push("Shorten sentences; use bullet points");
  if (totalWords > 1200)
    suggested_edits.push("Trim resume to 1–2 pages");

  return {
    score,
    breakdown,
    keyword_gaps,
    highlights,
    issues,
    suggested_edits,
    meta: {
      totalWords,
      avgSentenceLen,
      years: Array.from(new Set(years)),
    },
  };
}



// =============================================
// NEW: AI-POWERED ANALYSIS (3-Tier System)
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

// AI-powered resume analysis (3-tier: Cloud -> Local -> Rules)
app.post("/api/ai-ats-check", upload.single("resume"), async (req, res) => {
  console.log("AI analysis requested for:", req.file?.originalname);
  
  try {
    const jd = req.body.jobDescription || "";
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    let txt;
    try {
      txt = await extractTextFromFileNew(req.file.path, req.file.originalname, req.file.mimetype);
      console.log("Text extraction successful:", txt.length, "chars");
    } catch (extractError) {
      console.error("Extraction failed:", extractError.message);
      return res.status(400).json({ 
        error: "Text extraction failed",
        message: extractError.message,
        suggestion: "Try converting to TXT or DOCX format"
      });
    }

    // Use 3-tier AI system for analysis
    console.log("Starting 3-tier AI analysis...");
    const aiResult = await aiOrchestrator.analyzeResume(txt, jd, {
      detailed: true,
      includeSuggestions: true
    });

    // Clean up file
    await fs.unlink(req.file.path).catch(() => {});
    console.log("File cleaned up");

    return res.json({ 
      success: true,
      result: aiResult,
      analysis_source: aiResult.metadata?.usedTier || 'unknown',
      message: "Analysis completed using " + (aiResult.metadata?.usedTier || 'unknown') + " tier"
    });
  } catch (err) {
    console.error("AI analysis error:", err);
    return res.status(500).json({ 
      success: false,
      error: err.message,
      fallback: "Try the /api/ats-check endpoint for rules-based analysis"
    });
  }
});

// =============================================
// ORIGINAL: Rules-based ATS (Backward Compatible)
// =============================================

// ============================================
// NEW: AI-POWERED ANALYSIS (3-Tier System)
// ============================================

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

// AI-powered resume analysis (3-tier: Cloud -> Local -> Rules)
app.post("/api/ai-ats-check", upload.single("resume"), async (req, res) => {
  console.log("AI analysis requested for:", req.file?.originalname);
  
  try {
    const jd = req.body.jobDescription || "";
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    let txt;
    try {
      txt = await extractTextFromFileNew(req.file.path, req.file.originalname, req.file.mimetype);
      console.log("Text extraction successful:", txt.length, "chars");
    } catch (extractError) {
      console.error("Extraction failed:", extractError.message);
      return res.status(400).json({ 
        error: "Text extraction failed",
        message: extractError.message,
        suggestion: "Try converting to TXT or DOCX format"
      });
    }

    // Use 3-tier AI system for analysis
    console.log("Starting 3-tier AI analysis...");
    const aiResult = await aiOrchestrator.analyzeResume(txt, jd, {
      detailed: true,
      includeSuggestions: true
    });

    // Clean up file
    await fs.unlink(req.file.path).catch(() => {});
    console.log("File cleaned up");

    return res.json({ 
      success: true,
      result: aiResult,
      analysis_source: aiResult.metadata?.usedTier || 'unknown',
      message: "Analysis completed using " + (aiResult.metadata?.usedTier || 'unknown') + " tier"
    });
  } catch (err) {
    console.error("AI analysis error:", err);
    return res.status(500).json({ 
      success: false,
      error: err.message,
      fallback: "Try the /api/ats-check endpoint for rules-based analysis"
    });
  }
});

// ============================================
// ORIGINAL: Rules-based ATS (Backward Compatible)
// ============================================

app.post("/api/ats-check", upload.single("resume"), async (req, res) => {
  try {
    const jd = req.body.jobDescription || "";
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const txt = await extractTextFromFileNew(req.file.path, req.file.originalname, req.file.mimetype);

    await fs.unlink(req.file.path).catch(() => {});

    const result = scoreResume(txt, jd);
    return res.json({ 
      result,
      analysis_source: "legacy_rules",
      message: "Using rules-based ATS (original system)"
    });
  } catch (err) {
    console.error("ATS error", err);
    return res.status(500).json({ error: err.message });
  }
});

// Simple test endpoint
app.get('/api/test', (req, res) => {
  res.json({ message: 'Server is running!', timestamp: new Date().toISOString() });
});

// Global error handler - catch any unhandled errors
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(200).json({
    status: 'error',
    error: err.message || 'Internal server error',
    solution: 'Check server logs for details'
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🔥 Server running at http://localhost:${PORT} with 3-tier AI system`);
  console.log(`AI Health: http://localhost:${PORT}/api/ai-health`);
  console.log(`AI Analysis: POST http://localhost:${PORT}/api/ai-ats-check`);
  console.log(`Legacy ATS: POST http://localhost:${PORT}/api/ats-check`);
  console.log(`✅ Test endpoint: http://localhost:${PORT}/api/test`);
  console.log(`✅ Health check: http://localhost:${PORT}/api/ollama-health`);
});
