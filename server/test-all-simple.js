const AIOrchestrator = require('./ai-system/orchestrator.cjs');
const fs = require('fs');

async function test() {
  console.log('Testing All 3 Tiers...\n');
  
  const orchestrator = new AIOrchestrator({
    enableCloudAI: true,  // Change to false if no API key
    enableLocalAI: true,
    enableRulesATS: true
  });
  
  // Check health first
  console.log('1. Checking system health...');
  try {
    const health = await orchestrator.checkHealth();
    console.log(`   Cloud AI: ${health.cloud.status}`);
    console.log(`   Local AI: ${health.local.status}`);
    console.log(`   Rules ATS: ${health.rules.status}`);
  } catch (e) {
    console.log(`   Health check error: ${e.message}`);
  }
  
  // Test analysis
  console.log('\n2. Testing analysis...');
  const resume = fs.readFileSync('test-resume-upload.txt', 'utf8');
  const job = 'Senior Software Engineer with JavaScript';
  
  try {
    const start = Date.now();
    const result = await orchestrator.analyzeResume(resume, job);
    const time = Date.now() - start;
    
    console.log(`   ✅ Analysis complete in ${time}ms`);
    console.log(`   Final tier: ${result.metadata.usedTier}`);
    console.log(`   Score: ${result.score}/100`);
    
    if (result.metadata.tierAttempts) {
      console.log(`   Tried: ${result.metadata.tierAttempts.map(a => a.tier).join(' → ')}`);
    }
  } catch (error) {
    console.log(`   ❌ Analysis failed: ${error.message}`);
  }
}

test().catch(console.error);
