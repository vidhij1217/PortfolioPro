const axios = require('axios');

async function debug() {
  const baseURL = 'http://localhost:11434';
  
  console.log('Testing Ollama endpoints...\n');
  
  // Test 1: Basic endpoint (should work)
  try {
    console.log('1. Testing /api/tags...');
    const response = await axios.get(`${baseURL}/api/tags`, { timeout: 3000 });
    console.log(`   ✅ Success: ${response.data.models.length} models`);
    console.log(`   Models: ${response.data.models.map(m => m.name).join(', ')}`);
  } catch (error) {
    console.log(`   ❌ Failed: ${error.message}`);
  }
  
  // Test 2: Generate endpoint (might be wrong)
  try {
    console.log('\n2. Testing /api/generate...');
    const response = await axios.post(`${baseURL}/api/generate`, {
      model: 'mistral',
      prompt: 'test',
      stream: false
    }, { timeout: 5000 });
    console.log(`   ✅ Success: ${response.data.response.length} chars`);
  } catch (error) {
    console.log(`   ❌ Failed: ${error.message}`);
    console.log(`   Status: ${error.response?.status}`);
    console.log(`   Data: ${JSON.stringify(error.response?.data)}`);
  }
  
  // Test 3: Chat endpoint (newer API)
  try {
    console.log('\n3. Testing /api/chat...');
    const response = await axios.post(`${baseURL}/api/chat`, {
      model: 'mistral',
      messages: [{ role: 'user', content: 'test' }],
      stream: false
    }, { timeout: 5000 });
    console.log(`   ✅ Success: ${response.data.message.content.length} chars`);
  } catch (error) {
    console.log(`   ❌ Failed: ${error.message}`);
    if (error.response?.status === 404) {
      console.log('   Note: /api/chat might not be available in your Ollama version');
    }
  }
}

debug().catch(console.error);
