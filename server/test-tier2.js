const AIOrchestrator = require('./ai-system/orchestrator.cjs');
const fs = require('fs');

async function test() {
  const orchestrator = new AIOrchestrator({
    enableCloudAI: false,
    enableLocalAI: true,
    enableRulesATS: true,
    timeoutMs: { local: 10000, rules: 2000 }
  });
  
  const resume = fs.readFileSync('test-resume-upload.txt', 'utf8');
  const job = 'JavaScript Developer';
  
  console.log('Testing Tier 2 (Local AI) with fallback to Tier 3...');
  const start = Date.now();
  const result = await orchestrator.analyzeResume(resume, job);
  const time = Date.now() - start;
  
  console.log(`✅ Success in ${time}ms`);
  console.log(`Score: ${result.score}/100`);
  console.log(`Tier used: ${result.metadata.usedTier}`);
  
  if (result.metadata.tierAttempts) {
    console.log('Attempts:');
    result.metadata.tierAttempts.forEach(attempt => {
      console.log(`  ${attempt.tier}: ${attempt.success ? '✓' : '✗'} ${attempt.time}ms`);
    });
  }
}

test().catch(console.error);
