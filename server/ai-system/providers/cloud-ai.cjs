/**
 * Tier 1: Cloud AI Provider (Groq/OpenAI)
 * Fastest, most capable AI analysis
 */

const logger = require('../utils/logger.cjs');

class CloudAIProvider {
  constructor() {
    this.name = 'Cloud AI';
    this.provider = null;
    this.isConfigured = false;
    this._init();
  }

  _init() {
    try {
      // Try Groq first
      const Groq = require('groq-sdk');
      this.provider = new Groq({ 
        apiKey: process.env.GROQ_API_KEY 
      });
      this.isConfigured = !!process.env.GROQ_API_KEY;
      logger.info('Groq SDK initialized');
    } catch (error) {
      logger.warn('Groq SDK not available, trying OpenAI...');
      
      try {
        const OpenAI = require('openai');
        this.provider = new OpenAI({ 
          apiKey: process.env.OPENAI_API_KEY 
        });
        this.isConfigured = !!process.env.OPENAI_API_KEY;
        logger.info('OpenAI SDK initialized');
      } catch (error2) {
        logger.warn('No cloud AI provider available');
        this.provider = null;
        this.isConfigured = false;
      }
    }
  }

  async analyze(resumeText, jobDescription, options = {}) {
    if (!this.isConfigured) {
      throw new Error('Cloud AI not configured. Set GROQ_API_KEY or OPENAI_API_KEY.');
    }

    const prompt = this._createAnalysisPrompt(resumeText, jobDescription, options);
    
    try {
      logger.tier('cloud', 'Sending request to cloud AI...');
      
      let response;
      if (this.provider.constructor.name === 'Groq') {
        // Groq API call
        response = await this.provider.chat.completions.create({
          model: options.model || process.env.GROQ_MODEL || 'qwen/qwen3-32b',
          messages: [{ role: 'user', content: prompt }],
          temperature: options.temperature || 0.3,
          max_tokens: options.maxTokens || 2000
        });
      } else {
        // OpenAI API call
        response = await this.provider.chat.completions.create({
          model: options.model || 'gpt-4-turbo-preview',
          messages: [{ role: 'user', content: prompt }],
          temperature: options.temperature || 0.3,
          max_tokens: options.maxTokens || 2000
        });
      }
      
      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('Empty response from cloud AI');
      }
      
      return this._parseResponse(content);
      
    } catch (error) {
      logger.error('Cloud AI analysis failed:', error.message);
      throw new Error(`Cloud AI error: ${error.message}`);
    }
  }

  async healthCheck() {
    if (!this.isConfigured) {
      throw new Error('Cloud AI not configured');
    }
    
    try {
      // Simple health check - ask for a one-word response
      const response = await this.provider.chat.completions.create({
        model: process.env.GROQ_MODEL || 'qwen/qwen3-32b',
        messages: [{ role: 'user', content: 'Respond with "healthy"' }],
        max_tokens: 10
      });
      
      return response.choices[0]?.message?.content?.toLowerCase().includes('healthy');
    } catch (error) {
      throw new Error(`Cloud AI health check failed: ${error.message}`);
    }
  }

  _createAnalysisPrompt(resumeText, jobDescription, options) {
    return `
    You are an expert ATS (Applicant Tracking System) analyst. Analyze this resume against the job description.

    RESUME:
    ${resumeText.substring(0, 4000)} ${resumeText.length > 4000 ? '... (truncated)' : ''}

    JOB DESCRIPTION:
    ${jobDescription}

    Analyze and return a JSON object with this exact structure:
    {
      "score": 0-100,
      "breakdown": {
        "skills_match": 0-100,
        "experience_match": 0-100,
        "education_match": 0-100,
        "keyword_match": 0-100,
        "format_quality": 0-100
      },
      "strengths": ["array", "of", "strengths"],
      "weaknesses": ["array", "of", "weaknesses"],
      "missing_keywords": ["keywords", "from", "job", "description"],
      "suggestions": ["specific", "actionable", "suggestions"],
      "ai_insights": "Detailed AI analysis paragraph here"
    }

    Be critical but constructive. Focus on actionable feedback.
    `;
  }

  _parseResponse(content) {
    try {
      // Try to extract JSON from response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      // If no JSON found, create a structured response
      return {
        score: 75,
        breakdown: {
          skills_match: 70,
          experience_match: 75,
          education_match: 80,
          keyword_match: 70,
          format_quality: 85
        },
        strengths: ['Basic structure present'],
        weaknesses: ['Could not parse AI response'],
        missing_keywords: [],
        suggestions: ['AI response format issue'],
        ai_insights: content.substring(0, 500)
      };
    } catch (error) {
      logger.error('Failed to parse cloud AI response:', error);
      throw new Error('Invalid response format from cloud AI');
    }
  }
}

// Singleton instance
const cloudAI = new CloudAIProvider();
module.exports = cloudAI;
