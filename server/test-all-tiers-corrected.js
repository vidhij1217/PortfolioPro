const AIOrchestrator = require('./ai-system/orchestrator.cjs');
const fs = require('fs');

async function testAllTiers() {
  console.log('🧪 TESTING ALL 3 AI TIERS\n');
  console.log('='.repeat(50));
  
  const testResume = fs.readFileSync('test-resume-upload.txt', 'utf8');
  const testJob = 'Senior JavaScript Developer with React and Node.js experience';
  
  // Test 1: Rules ATS Only (Tier 3)
  console.log('\n1. TIER 3: Rules ATS (Always works)');
  const rulesOnly = new AIOrchestrator({
    enableCloudAI: false,
    enableLocalAI: false,
    enableRulesATS: true
  });
  
  try {
    const start = Date.now();
    const result = await rulesOnly.analyzeResume(testResume, testJob, { fast: true });
    const time = Date.now() - start;
    console.log(`   ✅ Success in ${time}ms`);
    console.log(`   Score: ${result.score}/100`);
    console.log(`   Tier: ${result.metadata.usedTier}`);
  } catch (error) {
    console.log(`   ❌ Failed: ${error.message}`);
  }
  
  // Test 2: Local + Rules (Tiers 2 + 3)
  console.log('\n2. TIER 2 + 3: Local AI → Rules ATS');
  const localAndRules = new AIOrchestrator({
    enableCloudAI: false,
    enableLocalAI: true,
    enableRulesATS: true,
    timeoutMs: { local: 8000, rules: 2000 }
  });
  
  try {
    const start = Date.now();
    const result = await localAndRules.analyzeResume(testResume, testJob);
    const time = Date.now() - start;
    console.log(`   ✅ Success in ${time}ms`);
    console.log(`   Score: ${result.score}/100`);
    console.log(`   Tier: ${result.metadata.usedTier}`);
    console.log(`   Attempts: ${result.metadata.tierAttempts?.length || 1}`);
  } catch (error) {
    console.log(`   ❌ Failed: ${error.message}`);
  }
  
  // Test 3: All Tiers (1 + 2 + 3)
  console.log('\n3. ALL TIERS: Cloud → Local → Rules');
  const allTiers = new AIOrchestrator({
    enableCloudAI: true,
    enableLocalAI: true,
    enableRulesATS: true,
    timeoutMs: { cloud: 5000, local: 8000, rules: 2000 }
  });
  
  try {
    const start = Date.now();
    const result = await allTiers.analyzeResume(testResume, testJob);
    const time = Date.now() - start;
    console.log(`   ✅ Success in ${time}ms`);
    console.log(`   Score: ${result.score}/100`);
    console.log(`   Tier: ${result.metadata.usedTier}`);
    if (result.metadata.tierAttempts) {
      const attempts = result.metadata.tierAttempts.map(a => 
        `${a.tier}:${a.success ? '✓' : '✗'}`
      ).join(', ');
      console.log(`   Attempts: ${attempts}`);
    }
  } catch (error) {
    console.log(`   ❌ Failed: ${error.message}`);
    console.log(`   Note: Cloud AI requires GROQ_API_KEY in .env`);
  }
  
  // Test 4: Health Check
  console.log('\n4. SYSTEM HEALTH CHECK');
  const orchestrator = new AIOrchestrator();
  try {
    const health = await orchestrator.checkHealth();
    console.log('   Cloud AI:', health.cloud.status);
    console.log('   Local AI:', health.local.status);
    console.log('   Rules ATS:', health.rules.status);
    console.log('   Summary:', health.summary);
  } catch (error) {
    console.log(`   ❌ Health check failed: ${error.message}`);
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('🎯 TEST COMPLETE');
  console.log('\nRECOMMENDATIONS:');
  console.log('1. Add GROQ_API_KEY to .env for Cloud AI (Tier 1)');
  console.log('2. Run: ollama pull llama3.2 for faster Local AI');
  console.log('3. Restart server after changes');
}

testAllTiers().catch(console.error);
