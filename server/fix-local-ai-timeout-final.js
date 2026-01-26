const fs = require('fs');
const path = require('path');

console.log('Optimizing Local AI timeout...\n');

const localAIPath = path.join(__dirname, 'ai-system/providers/local-ai.cjs');
let content = fs.readFileSync(localAIPath, 'utf8');

// 1. Reduce timeout to 10 seconds
content = content.replace(/this\.timeout = \d+;/g, 'this.timeout = 10000;');

// 2. Use faster model by default
content = content.replace(/this\.defaultModel = .*?;/g, 'this.defaultModel = process.env.OLLAMA_MODEL || \'llama3.2\';');

// 3. Add fast mode
if (!content.includes('fast: true')) {
  content = content.replace(
    'async analyze(resumeText, jobDescription, options = {}) {',
    'async analyze(resumeText, jobDescription, options = {}) {\n    if (options.fast) {\n      return this._fastAnalyze(resumeText, jobDescription, options);\n    }'
  );
}

// Add _fastAnalyze method if not exists
if (!content.includes('_fastAnalyze')) {
  const fastMethod = `
  async _fastAnalyze(resumeText, jobDescription, options) {
    console.log('[LOCAL AI] Using fast mode');
    const prompt = \`Quick score 0-100 for resume vs job: "\${jobDescription}". Just return number.\`;
    
    try {
      const axios = require('axios');
      const response = await axios.post(\`\${this.baseURL}/api/generate\`, {
        model: this.defaultModel,
        prompt: prompt,
        stream: false,
        options: { temperature: 0.1, num_predict: 50 }
      }, { timeout: 5000 });
      
      const score = parseInt(response.data.response) || 50;
      return {
        score: Math.min(score, 100),
        breakdown: { skills_match: score, experience_match: score, education_match: score },
        strengths: ['Fast local AI analysis'],
        weaknesses: ['Quick assessment only'],
        suggestions: ['Use cloud AI for detailed analysis'],
        source: 'local-ai-fast',
        model: this.defaultModel
      };
    } catch (error) {
      throw new Error(\`Fast mode failed: \${error.message}\`);
    }
  }`;
  
  // Insert before the last closing brace
  content = content.replace(/\n\}$/, fastMethod + '\n}');
}

fs.writeFileSync(localAIPath, content);
console.log('✅ Local AI optimized for speed!');
console.log('• Timeout: 10 seconds');
console.log('• Default model: llama3.2 (fastest)');
console.log('• Fast mode: 5 second analysis');
