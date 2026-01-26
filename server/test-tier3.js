const AIOrchestrator = require('./ai-system/orchestrator.cjs');
const fs = require('fs');

async function test() {
  const orchestrator = new AIOrchestrator({
    enableCloudAI: false,
    enableLocalAI: false,
    enableRulesATS: true
  });
  
  const resume = fs.readFileSync('test-resume-upload.txt', 'utf8');
  const job = 'JavaScript Developer';
  
  console.log('Testing Tier 3 (Rules ATS)...');
  const start = Date.now();
  const result = await orchestrator.analyzeResume(resume, job);
  const time = Date.now() - start;
  
  console.log(`✅ Success in ${time}ms`);
  console.log(`Score: ${result.score}/100`);
  console.log(`Tier used: ${result.metadata.usedTier}`);
}

test().catch(console.error);
