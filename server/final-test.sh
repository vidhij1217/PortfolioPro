#!/bin/bash
echo "=== FINAL UPLOAD TEST ==="
echo ""

# 1. Check server status
echo "1. Server status:"
curl -s -o /dev/null -w "%{http_code}" http://localhost:3001 && echo " ✅ Running" || echo " ❌ Not running"

# 2. Create test file
echo -e "\n2. Creating test file..."
cat > test-final-upload.txt << 'TESTFILE'
Test Resume for Final Verification
Name: Test User
Skills: JavaScript, Python, React
Experience: 3 years web development
This file has enough content for successful extraction.
TESTFILE
echo "   Created test-final-upload.txt"

# 3. Test upload
echo -e "\n3. Testing upload..."
curl -X POST http://localhost:3001/api/ats-check \
  -F "resume=@test-final-upload.txt" \
  -F "jobDescription=software developer" \
  -s 2>/dev/null | python3 -m json.tool 2>/dev/null || \
  curl -X POST http://localhost:3001/api/ats-check \
    -F "resume=@test-final-upload.txt" \
    -F "jobDescription=software developer" \
    -s

# 4. Cleanup
echo -e "\n4. Cleanup..."
rm -f test-final-upload.txt
echo "   Test complete!"
