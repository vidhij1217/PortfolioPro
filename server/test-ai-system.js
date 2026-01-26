const AIOrchestrator = require('./ai-system/orchestrator.cjs');

async function testAISystem() {
  console.log('🚀 Testing 3-Tier AI System\n');
  
  // Create orchestrator
  const orchestrator = new AIOrchestrator({
    enableCloudAI: false, // Disable for now since we don't have API keys
    enableLocalAI: true,
    enableRulesATS: true,
    timeoutMs: {
      cloud: 5000,
      local: 30000,
      rules: 3000
    }
  });
  
  // Test health check
  console.log('1. Testing health check:');
  try {
    const health = await orchestrator.checkHealth();
    console.log('   ✅ Health check completed');
    console.log('   Cloud AI:', health.cloud.status);
    console.log('   Local AI:', health.local.status);
    console.log('   Rules ATS:', health.rules.status);
  } catch (error) {
    console.log('   ❌ Health check failed:', error.message);
  }
  
  // Test analysis with sample data
  console.log('\n2. Testing resume analysis:');
  
  const sampleResume = `
  John Doe - Software Developer
  
  CONTACT
  Email: john@example.com
  Phone: (123) 456-7890
  
  SUMMARY
  Experienced software developer with 5 years in web development.
  
  SKILLS
  - JavaScript, React, Node.js
  - Python, Django
  - AWS, Docker
  - Git, CI/CD
  
  EXPERIENCE
  Senior Developer at Tech Corp (2020-2024)
  - Built scalable microservices
  - Led team of 5 developers
  
  EDUCATION
  BS Computer Science, University of Tech (2019)
  `;
  
  const sampleJob = `
  Software Developer with JavaScript and React experience.
  Looking for someone with cloud experience (AWS) and team leadership.
  `;
  
  try {
    console.log('   Starting 3-tier analysis...');
    const startTime = Date.now();
    
    const result = await orchestrator.analyzeResume(sampleResume, sampleJob, {
      detailed: true
    });
    
    const analysisTime = Date.now() - startTime;
    
    console.log(`   ✅ Analysis completed in ${analysisTime}ms`);
    console.log(`   Used tier: ${result.metadata.usedTier}`);
    console.log(`   Score: ${result.score}/100`);
    console.log(`   Strengths: ${result.strengths.length}`);
    console.log(`   Suggestions: ${result.suggestions.length}`);
    
    // Show a suggestion
    if (result.suggestions.length > 0) {
      console.log(`   Sample suggestion: "${result.suggestions[0]}"`);
    }
    
  } catch (error) {
    console.log('   ❌ Analysis failed:', error.message);
  }
  
  console.log('\n3. System status:');
  const status = orchestrator.getStatus();
  console.log('   Tiers available:');
  console.log('   - Cloud AI:', status.tiers.cloud);
  console.log('   - Local AI:', status.tiers.local);
  console.log('   - Rules ATS:', status.tiers.rules);
  
  console.log('\n🎯 3-Tier AI System Test Complete!');
}

testAISystem().catch(console.error);
