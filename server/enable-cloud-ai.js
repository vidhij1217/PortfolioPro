const fs = require('fs');
const path = require('path');

console.log('Enabling Cloud AI...\n');

const filePath = path.join(__dirname, 'index.cjs');
let content = fs.readFileSync(filePath, 'utf8');

// Change enableCloudAI from false to true
content = content.replace(
  'enableCloudAI: false,  // Disable until we have API keys',
  'enableCloudAI: true,   // Enabled with Groq API key'
);

fs.writeFileSync(filePath, content);
console.log('✅ Cloud AI enabled!');
console.log('\nRestart server:');
console.log('pkill -f "node index.cjs"');
console.log('node index.cjs');
