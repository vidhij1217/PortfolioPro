#!/bin/bash
echo "Opening index.cjs for editing..."
echo "Make these changes manually:"
echo ""
echo "1. Add AI imports after 'const geminiAts = require(\"./ats-gemini.cjs\");'"
echo "2. Add new endpoints before existing /api/ats-check"
echo "3. Update startup message"
echo ""
echo "Press Enter when ready to edit..."
read

# Open the file in nano
nano index.cjs

echo ""
echo "Done! Now test the integration."
