const { extractTextFromFile } = require('./extractText.cjs');
const fs = require('fs');

// Create test file
fs.writeFileSync('test-upload.txt', 
  'Test Resume\nName: John Doe\nSkills: JavaScript, React\nExperience: 5 years');

async function test() {
  try {
    console.log('Testing extraction with correct signature...');
    const text = await extractTextFromFile(
      'test-upload.txt',
      'test-resume.txt',
      'text/plain'
    );
    console.log('✅ SUCCESS!');
    console.log('Length:', text.length);
    console.log('Text:', text.substring(0, 100));
  } catch (error) {
    console.log('❌ FAILED:', error.message);
  }
}

test();
