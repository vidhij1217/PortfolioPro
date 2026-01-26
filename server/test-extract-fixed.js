const { extractTextFromFile } = require('./extractText.cjs');
const fs = require('fs');

console.log('🧪 Testing FIXED extraction...\n');

// Create test file
const testContent = 'Test Resume\nName: John Doe\nSkills: JavaScript, React\nExperience: 5 years\nEducation: Computer Science\nProjects: Built web apps';
fs.writeFileSync('test.txt', testContent);

async function test() {
  try {
    console.log('Test 1: TXT file with correct params');
    const text = await extractTextFromFile(
      'test.txt',           // filepath
      'resume.txt',         // originalname
      'text/plain'          // mimetype
    );
    console.log(`✅ SUCCESS! Length: ${text.length} chars`);
    console.log(`Preview: "${text.substring(0, 80)}..."\n`);
    
    // Test error case
    console.log('Test 2: Invalid file type (should fail)');
    try {
      await extractTextFromFile('test.txt', 'resume.jpg', 'image/jpeg');
      console.log('❌ Should have failed but didnt\n');
    } catch (e) {
      console.log(`✅ Correctly failed: ${e.message}\n`);
    }
    
    // Test short file
    console.log('Test 3: Short file (should fail)');
    fs.writeFileSync('short.txt', 'Too short');
    try {
      await extractTextFromFile('short.txt', 'short.txt', 'text/plain');
      console.log('❌ Should have failed but didnt\n');
    } catch (e) {
      console.log(`✅ Correctly failed: ${e.message}\n`);
    }
    
    // Cleanup
    fs.unlinkSync('test.txt');
    fs.unlinkSync('short.txt');
    
  } catch (error) {
    console.log('❌ MAIN TEST FAILED:', error.message);
  }
}

test();
