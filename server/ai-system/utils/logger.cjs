/**
 * Unified logger for AI system
 */

const logLevels = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3
};

const currentLevel = process.env.AI_LOG_LEVEL 
  ? logLevels[process.env.AI_LOG_LEVEL.toUpperCase()] || logLevels.INFO
  : logLevels.INFO;

class Logger {
  static debug(message, ...args) {
    if (currentLevel <= logLevels.DEBUG) {
      console.log(`[AI DEBUG] ${message}`, ...args);
    }
  }
  
  static info(message, ...args) {
    if (currentLevel <= logLevels.INFO) {
      console.log(`[AI INFO] ${message}`, ...args);
    }
  }
  
  static warn(message, ...args) {
    if (currentLevel <= logLevels.WARN) {
      console.warn(`[AI WARN] ${message}`, ...args);
    }
  }
  
  static error(message, ...args) {
    if (currentLevel <= logLevels.ERROR) {
      console.error(`[AI ERROR] ${message}`, ...args);
    }
  }
  
  static tier(tier, message, ...args) {
    const tierEmoji = {
      'cloud': '☁️',
      'local': '🏠', 
      'rules': '⚙️'
    };
    console.log(`${tierEmoji[tier] || '🔧'} [TIER ${tier.toUpperCase()}] ${message}`, ...args);
  }
}

module.exports = Logger;
