/**
 * Tier 2: Local AI Provider (Ollama)
 * Privacy-focused fallback when cloud is unavailable
 */

const logger = require('../utils/logger.cjs');
const axios = require('axios');

class LocalAIProvider {
  constructor() {
    this.name = 'Local AI (Ollama)';
    this.baseURL = process.env.OLLAMA_URL || 'http://localhost:11434';
    this.defaultModel = process.env.OLLAMA_MODEL || 'llama3.2';
    this.timeout = 10000; // 45 seconds for local LLM
  }

  async analyze(resumeText, jobDescription, options = {}) {
    if (options.fast) {
      return this._fastAnalyze(resumeText, jobDescription, options);
    }
    try {
      logger.tier('local', 'Starting local AI analysis...');
      
      // Check if Ollama is available
      await this.healthCheck();
      
      const prompt = this._createAnalysisPrompt(resumeText, jobDescription, options);
      
      const response = await axios.post(`${this.baseURL}/api/generate`, {
        model: options.model || this.defaultModel,
        prompt: prompt,
        stream: false,
        options: {
          temperature: options.temperature || 0.3,
          num_predict: options.maxTokens || 1500
        }
      }, {
        timeout: this.timeout
      });
      
      if (!response.data?.response) {
        throw new Error('Empty response from Ollama');
      }
      
      return this._parseResponse(response.data.response);
      
    } catch (error) {
      logger.error('Local AI analysis failed:', error.message);
      throw new Error(`Local AI error: ${error.message}`);
    }
  }

  async healthCheck() {
    try {
      const response = await axios.get(`${this.baseURL}/api/tags`, {
        timeout: 5000
      });
      
      if (!response.data?.models?.length) {
        throw new Error('No models available in Ollama');
      }
      
      logger.debug(`Ollama healthy, models: ${response.data.models.map(m => m.name).join(', ')}`);
      return true;
    } catch (error) {
      throw new Error(`Ollama unavailable: ${error.message}`);
    }
  }

  _createAnalysisPrompt(resumeText, jobDescription, options) {
    // Truncate if too long for local model
    const maxLength = 3000;
    const truncatedResume = resumeText.length > maxLength 
      ? resumeText.substring(0, maxLength) + '... (truncated)'
      : resumeText;
    
    return `[INST] You are an ATS (Applicant Tracking System) analyst. Analyze this resume against the job description.

RESUME:
${truncatedResume}

JOB DESCRIPTION:
${jobDescription}

Provide your analysis in this JSON format:
{
  "score": 0-100,
  "breakdown": {
    "skills_match": 0-100,
    "experience_match": 0-100,
    "education_match": 0-100
  },
  "strengths": ["list", "of", "strengths"],
  "weaknesses": ["list", "of", "weaknesses"],
  "suggestions": ["actionable", "suggestions"],
  "summary": "Brief summary paragraph"
}

Be concise and practical. Focus on the most important points.
[/INST]

Here is my analysis in the requested JSON format:
`;
  }

  _parseResponse(content) {
    try {
      // Try to extract JSON
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          ...parsed,
          source: 'local-ai',
          model: this.defaultModel
        };
      }
      
      // Fallback if no JSON
      return {
        score: 65,
        breakdown: {
          skills_match: 60,
          experience_match: 65,
          education_match: 70
        },
        strengths: ['Local AI analysis completed'],
        weaknesses: ['Response format issue'],
        suggestions: ['Could not parse structured response'],
        summary: content.substring(0, 300),
        source: 'local-ai',
        model: this.defaultModel
      };
    } catch (error) {
      logger.error('Failed to parse local AI response:', error);
      throw new Error('Invalid response format from local AI');
    }
  }
}

// Singleton instance
const localAI = new LocalAIProvider();
module.exports = localAI;
