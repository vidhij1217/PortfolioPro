/**
 * Tier 2: Fixed Local AI Provider (Ollama)
 * Uses correct API endpoints
 */

const logger = require('../utils/logger.cjs');
const axios = require('axios');

class LocalAIProvider {
  constructor() {
    this.name = 'Local AI (Ollama)';
    this.baseURL = process.env.OLLAMA_URL || 'http://localhost:11434';
    this.defaultModel = process.env.OLLAMA_MODEL || 'mistral:latest';
    this.timeout = 15000; // 15 seconds
    this.isAvailable = false;
    
    // Check availability
    this._checkAvailability().catch(() => {});
  }

  async _checkAvailability() {
    try {
      const response = await axios.get(`${this.baseURL}/api/tags`, {
        timeout: 3000
      });
      
      if (response.data?.models?.length) {
        this.isAvailable = true;
        this.models = response.data.models.map(m => m.name);
        logger.info(`✅ Ollama available with models: ${this.models.join(', ')}`);
        return true;
      }
    } catch (error) {
      logger.warn(`❌ Ollama not available: ${error.message}`);
      this.isAvailable = false;
    }
    return false;
  }

  async analyze(resumeText, jobDescription, options = {}) {
    if (!this.isAvailable) {
      throw new Error('Local AI (Ollama) is not available');
    }

    try {
      logger.tier('local', 'Starting analysis...');
      
      // Use simple prompt for reliability
      const prompt = this._createSimplePrompt(resumeText, jobDescription);
      
      // Try /api/generate first (older API)
      try {
        const response = await axios.post(`${this.baseURL}/api/generate`, {
          model: this.defaultModel,
          prompt: prompt,
          stream: false,
          options: {
            temperature: 0.3,
            num_predict: 500
          }
        }, {
          timeout: this.timeout
        });
        
        if (!response.data?.response) {
          throw new Error('Empty response from Ollama');
        }
        
        return this._parseResponse(response.data.response);
        
      } catch (generateError) {
        // If /api/generate fails, try /api/chat (newer API)
        logger.warn('/api/generate failed, trying /api/chat...');
        
        const response = await axios.post(`${this.baseURL}/api/chat`, {
          model: this.defaultModel,
          messages: [
            { role: 'system', content: 'You are an ATS analyst. Provide scores 0-100.' },
            { role: 'user', content: prompt }
          ],
          stream: false,
          options: {
            temperature: 0.3,
            num_predict: 500
          }
        }, {
          timeout: this.timeout
        });
        
        const content = response.data?.message?.content || '';
        if (!content) {
          throw new Error('Empty response from Ollama chat');
        }
        
        return this._parseResponse(content);
      }
      
    } catch (error) {
      logger.error('Local AI failed:', error.message);
      
      // If it's a 404, maybe Ollama version is different
      if (error.response?.status === 404) {
        throw new Error('Ollama API endpoint not found. Try updating Ollama: ollama upgrade');
      }
      
      throw new Error(`Local AI: ${error.message}`);
    }
  }

  async healthCheck() {
    try {
      const response = await axios.get(`${this.baseURL}/api/tags`, {
        timeout: 3000
      });
      
      const isHealthy = response.data?.models?.length > 0;
      this.isAvailable = isHealthy;
      return isHealthy;
    } catch (error) {
      this.isAvailable = false;
      throw new Error(`Ollama health check failed: ${error.message}`);
    }
  }

  _createSimplePrompt(resumeText, jobDescription) {
    // Keep it very simple
    const shortResume = resumeText.length > 1000 
      ? resumeText.substring(0, 1000) + '...' 
      : resumeText;
    
    return `Analyze this resume for job match. Give score 0-100 and brief feedback.

RESUME:
${shortResume}

JOB:
${jobDescription}

Provide output in this format:
Score: [number]
Feedback: [brief text]`;
  }

  _parseResponse(content) {
    try {
      // Extract score
      const scoreMatch = content.match(/Score:\s*(\d+)/i) || content.match(/(\d+)\s*\/\s*100/i);
      const score = scoreMatch ? Math.min(parseInt(scoreMatch[1]), 100) : 50;
      
      // Extract feedback
      const feedbackMatch = content.match(/Feedback:\s*(.+)/i);
      const feedback = feedbackMatch ? feedbackMatch[1] : 'Local AI analysis';
      
      return {
        score: score,
        breakdown: {
          skills_match: score,
          experience_match: score,
          education_match: score,
          local_ai: true
        },
        strengths: ['Local AI analysis completed'],
        weaknesses: ['Basic analysis only'],
        suggestions: ['Use cloud AI for detailed insights'],
        summary: feedback.substring(0, 200),
        source: 'local-ai',
        model: this.defaultModel
      };
    } catch (error) {
      logger.warn('Failed to parse local AI response, using fallback');
      return {
        score: 60,
        breakdown: { skills_match: 60, experience_match: 60, education_match: 60 },
        strengths: ['AI analysis completed'],
        weaknesses: ['Parsing issue'],
        suggestions: ['Consider cloud AI'],
        summary: 'Local AI fallback',
        source: 'local-ai-fallback'
      };
    }
  }
}

// Export singleton
module.exports = new LocalAIProvider();
