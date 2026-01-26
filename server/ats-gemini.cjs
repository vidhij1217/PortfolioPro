const express = require('express');
const router = express.Router();

// Gemini ATS is disabled in this deployment — stub endpoints
router.get('/ats-gemini/health', (req, res) => {
  res.json({ ok: false, reason: 'gemini_disabled' });
});

// If frontend expects the original route path, keep a general fallback
router.post('/ats-gemini/check', (req, res) => {
  res.status(501).json({ ok: false, reason: 'gemini_disabled' });
});

module.exports = router;
