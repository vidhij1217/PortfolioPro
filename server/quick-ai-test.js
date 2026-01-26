const fetch = require('node-fetch');

async function runTest() {
  console.log('🔄 Testing 3-tier AI system...\n');
  
  const testData = {
    resumeText: `Tanya Gupta
Software Developer
tanya@example.com
(555) 123-4567

SKILLS
JavaScript, React, Node.js, Python, HTML, CSS

EXPERIENCE
Junior Developer, Tech Solutions (2022-Present)
- Built web applications using React and Node.js
- Collaborated with team using Git

EDUCATION
Bachelor of Computer Science
University of Tech, 2018-2022`,

    jobDescription: `Software Developer
We are looking for a Software Developer with:
- 2+ years experience with JavaScript and React
- Node.js backend experience
- Familiarity with Python
- Computer Science degree
- Good communication skills`
  };

  try {
    console.log('📤 Sending request to /api/ai-ats-check...');
    const startTime = Date.now();
    
    const response = await fetch('http://localhost:3001/api/ai-ats-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testData),
      timeout: 45000 // 45 seconds
    });

    const endTime = Date.now();
    console.log(`⏱️  Response time: ${endTime - startTime}ms`);
    console.log(`📊 Status: ${response.status} ${response.statusText}`);

    if (response.ok) {
      const result = await response.json();
      console.log('\n✅ SUCCESS! Analysis completed');
      console.log(`🏷️  Tier used: ${result.metadata?.tier || 'unknown'}`);
      console.log(`🎯 Score: ${result.score || 'N/A'}/100`);
      console.log(`💪 Strengths: ${result.strengths?.join(', ') || 'None'}`);
      console.log(`📝 AI Insights: ${result.ai_insights?.substring(0, 100) || 'N/A'}...`);
      
      if (result.metadata?.processing_time_ms) {
        console.log(`⏱️  Total processing time: ${result.metadata.processing_time_ms}ms`);
      }
    } else {
      console.error('\n❌ Request failed');
      const errorText = await response.text();
      console.error('Error details:', errorText.substring(0, 200));
    }
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
  }
}

runTest();
