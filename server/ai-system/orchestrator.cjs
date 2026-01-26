/**
 * 🏗️ 3-Tier AI System Orchestrator
 * Tier 1: Cloud AI (Groq/OpenAI) - Fastest
 * Tier 2: Local AI (Ollama) - Fallback  
 * Tier 3: Rules-based ATS - Always works
 */

const cloudAI = require('./providers/cloud-ai.cjs');
const localAI = require('./providers/local-ai.cjs');
const rulesATS = require('./providers/rules-ats.cjs');
const logger = require('./utils/logger.cjs');

class AIOrchestrator {
  constructor(options = {}) {
    this.options = {
      enableCloudAI: true,
      enableLocalAI: true,
      enableRulesATS: true,
      timeoutMs: {
        cloud: 10000,    // 10 seconds for cloud
        local: 30000,    // 30 seconds for local
        rules: 5000      // 5 seconds for rules
      },
      ...options
    };
    
    this.tierStatus = {
      cloud: 'unknown',
      local: 'unknown',
      rules: 'unknown'
    };
  }

  /**
   * Analyze resume with 3-tier fallback system
   */
  async analyzeResume(resumeText, jobDescription, options = {}) {
    const analysisId = `analysis_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();
    
    logger.info(`[${analysisId}] Starting 3-tier analysis`);
    logger.debug(`[${analysisId}] Resume length: ${resumeText.length} chars`);
    logger.debug(`[${analysisId}] Job desc length: ${jobDescription.length} chars`);
    
    let result = null;
    let usedTier = 'none';
    let errors = [];
    
    // ===== TIER 1: CLOUD AI =====
    if (this.options.enableCloudAI) {
      try {
        logger.info(`[${analysisId}] Attempting Tier 1 (Cloud AI)...`);
        result = await this._withTimeout(
          cloudAI.analyze(resumeText, jobDescription, options),
          this.options.timeoutMs.cloud,
          'Cloud AI timeout'
        );
        usedTier = 'cloud';
        logger.info(`[${analysisId}] ✅ Tier 1 (Cloud AI) succeeded`);
      } catch (error) {
        errors.push({ tier: 'cloud', error: error.message });
        logger.warn(`[${analysisId}] ❌ Tier 1 (Cloud AI) failed: ${error.message}`);
      }
    }
    
    // ===== TIER 2: LOCAL AI =====
    if (!result && this.options.enableLocalAI) {
      try {
        logger.info(`[${analysisId}] Falling back to Tier 2 (Local AI)...`);
        result = await this._withTimeout(
          localAI.analyze(resumeText, jobDescription, options),
          this.options.timeoutMs.local,
          'Local AI timeout'
        );
        usedTier = 'local';
        logger.info(`[${analysisId}] ✅ Tier 2 (Local AI) succeeded`);
      } catch (error) {
        errors.push({ tier: 'local', error: error.message });
        logger.warn(`[${analysisId}] ❌ Tier 2 (Local AI) failed: ${error.message}`);
      }
    }
    
    // ===== TIER 3: RULES-BASED ATS =====
    if (!result && this.options.enableRulesATS) {
      try {
        logger.info(`[${analysisId}] Falling back to Tier 3 (Rules ATS)...`);
        result = await this._withTimeout(
          rulesATS.analyze(resumeText, jobDescription, options),
          this.options.timeoutMs.rules,
          'Rules ATS timeout'
        );
        usedTier = 'rules';
        logger.info(`[${analysisId}] ✅ Tier 3 (Rules ATS) succeeded`);
      } catch (error) {
        errors.push({ tier: 'rules', error: error.message });
        logger.error(`[${analysisId}] ❌ All tiers failed!`);
        throw new Error(`All AI tiers failed: ${errors.map(e => e.error).join('; ')}`);
      }
    }
    
    const analysisTime = Date.now() - startTime;
    
    // Add metadata to result
    result.metadata = {
      ...(result.metadata || {}),
      analysisId,
      usedTier,
      analysisTimeMs: analysisTime,
      tierErrors: errors,
      timestamp: new Date().toISOString()
    };
    
    logger.info(`[${analysisId}] Analysis complete in ${analysisTime}ms using Tier: ${usedTier}`);
    
    return result;
  }

  /**
   * Health check all tiers
   */
  async checkHealth() {
    const health = {
      cloud: { status: 'unknown', latency: null, error: null },
      local: { status: 'unknown', latency: null, error: null },
      rules: { status: 'unknown', latency: null, error: null },
      timestamp: new Date().toISOString()
    };
    
    // Check Cloud AI
    if (this.options.enableCloudAI) {
      try {
        const start = Date.now();
        await cloudAI.healthCheck();
        health.cloud = {
          status: 'healthy',
          latency: Date.now() - start,
          error: null
        };
      } catch (error) {
        health.cloud = {
          status: 'unhealthy',
          latency: null,
          error: error.message
        };
      }
    }
    
    // Check Local AI
    if (this.options.enableLocalAI) {
      try {
        const start = Date.now();
        await localAI.healthCheck();
        health.local = {
          status: 'healthy',
          latency: Date.now() - start,
          error: null
        };
      } catch (error) {
        health.local = {
          status: 'unhealthy',
          latency: null,
          error: error.message
        };
      }
    }
    
    // Check Rules ATS (always healthy)
    health.rules = {
      status: 'healthy',
      latency: 0,
      error: null
    };
    
    this.tierStatus = {
      cloud: health.cloud.status,
      local: health.local.status,
      rules: health.rules.status
    };
    
    return health;
  }

  /**
   * Get system status summary
   */
  getStatus() {
    return {
      tiers: this.tierStatus,
      options: this.options,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Helper: Timeout wrapper
   */
  async _withTimeout(promise, ms, errorMessage = 'Operation timeout') {
    let timeout;
    const timeoutPromise = new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error(errorMessage)), ms);
    });
    
    try {
      const result = await Promise.race([promise, timeoutPromise]);
      clearTimeout(timeout);
      return result;
    } catch (error) {
      clearTimeout(timeout);
      throw error;
    }
  }
}

module.exports = AIOrchestrator;
