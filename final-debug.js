const fs = require('fs');
const FormData = require('form-data');
const axios = require('axios');

async function debug() {
  console.log('🔍 Final debug test...\n');
  
  // Test what frontend is calling
  console.log('1. Testing what frontend SHOULD call (/api/ai-ats-check):');
  try {
    const form = new FormData();
    form.append('resume', fs.createReadStream('test-resume-upload.txt'));
    form.append('jobDescription', 'test job');
    
    const response = await axios.post('http://localhost:3001/api/ai-ats-check', form, {
      headers: form.getHeaders(),
      timeout: 30000
    });
    
    console.log('   ✅ Success!');
    console.log('   Status:', response.status);
    console.log('   Success:', response.data.success);
    console.log('   Score:', response.data.result?.score);
    console.log('   Tier:', response.data.analysis_source);
    
    if (!response.data.success) {
      console.log('   ❌ Backend returned success: false');
      console.log('   Error:', response.data.error);
    }
  } catch (error) {
    console.log('   ❌ Failed:', error.response?.data || error.message);
    if (error.response?.data) {
      console.log('   Full error:', JSON.stringify(error.response.data, null, 2));
    }
  }
  
  console.log('\n2. Testing old endpoint (/api/ollama-ats):');
  try {
    const form = new FormData();
    form.append('resume', fs.createReadStream('test-resume-upload.txt'));
    form.append('jobDescription', 'test job');
    
    const response = await axios.post('http://localhost:3001/api/ollama-ats', form, {
      headers: form.getHeaders(),
      timeout: 30000
    });
    
    console.log('   ✅ Success!');
    console.log('   Status:', response.status);
    console.log('   Success:', response.data.success);
  } catch (error) {
    console.log('   ❌ Failed:', error.response?.data?.error || error.message);
    if (error.response?.data?.error?.includes('Could not extract sufficient text')) {
      console.log('   ⚠️  This is the error the frontend was seeing!');
    }
  }
  
  console.log('\n🎯 DIAGNOSIS:');
  console.log('If /api/ai-ats-check works but frontend fails:');
  console.log('  • Frontend might still be calling wrong endpoint');
  console.log('  • Or frontend error handling needs adjustment');
  console.log('\nCheck browser console (F12) for exact network request');
}

debug().catch(console.error);
