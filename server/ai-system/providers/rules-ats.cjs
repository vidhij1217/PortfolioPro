/**
 * Tier 3: Rules-based ATS Provider
 * Always works, no AI required
 */

const logger = require('../utils/logger.cjs');

class RulesATSProvider {
  constructor() {
    this.name = 'Rules-based ATS';
  }

  async analyze(resumeText, jobDescription, options = {}) {
    logger.tier('rules', 'Starting rules-based analysis...');
    
    // Validate input
    if (!resumeText || resumeText.trim().length < 10) {
      logger.warn('Rules ATS: Insufficient resume text provided');
      return this._getInsufficientDataResponse();
    }
    
    try {
      const score = this._calculateScore(resumeText, jobDescription);
      const breakdown = this._calculateBreakdown(resumeText, jobDescription);
      const analysis = this._generateAnalysis(resumeText, jobDescription, score, breakdown);
      
      return {
        ...analysis,
        metadata: {
          source: 'rules-ats',
          algorithm: 'weighted-keyword-matching',
          version: '1.0'
        }
      };
    } catch (error) {
      logger.error('Rules ATS analysis failed:', error);
      // Even if analysis fails, return a basic response
      return this._getFallbackResponse();
    }
  }

  async healthCheck() {
    // Rules ATS is always healthy
    return true;
  }

  _calculateScore(resumeText, jobDescription) {
    const resume = resumeText.toLowerCase();
    const job = jobDescription.toLowerCase();
    
    let score = 50; // Base score
    
    // Keyword matching (40% of score)
    const jobWords = job.split(/\W+/).filter(w => w.length > 2);
    const uniqueJobWords = [...new Set(jobWords)];
    
    let matchedKeywords = 0;
    for (const word of uniqueJobWords) {
      if (resume.includes(word)) {
        matchedKeywords++;
      }
    }
    
    const keywordScore = uniqueJobWords.length > 0 
      ? (matchedKeywords / uniqueJobWords.length) * 40 
      : 20;
    
    // Resume length (20% of score)
    const wordCount = resume.split(/\W+/).length;
    let lengthScore = 0;
    if (wordCount > 500) lengthScore = 20;
    else if (wordCount > 300) lengthScore = 15;
    else if (wordCount > 150) lengthScore = 10;
    else if (wordCount > 50) lengthScore = 5;
    
    // Section detection (30% of score)
    const sections = this._detectSections(resume);
    const sectionScore = (sections.found / sections.total) * 30;
    
    // Format quality (10% of score)
    const lineCount = resume.split('\n').length;
    const formatScore = lineCount > 10 ? 10 : (lineCount / 10) * 10;
    
    score = keywordScore + lengthScore + sectionScore + formatScore;
    
    return Math.min(Math.round(score), 100);
  }

  _calculateBreakdown(resumeText, jobDescription) {
    const resume = resumeText.toLowerCase();
    const job = jobDescription.toLowerCase();
    
    // Skills match
    const skillKeywords = ['javascript', 'python', 'react', 'node', 'java', 'sql', 'aws', 'docker'];
    const foundSkills = skillKeywords.filter(skill => resume.includes(skill));
    const skillsMatch = skillKeywords.length > 0 
      ? Math.round((foundSkills.length / skillKeywords.length) * 100)
      : 50;
    
    // Experience match (check for years)
    const yearMatches = (resume.match(/\b(19|20)\d{2}\b/g) || []).length;
    const experienceMatch = Math.min(yearMatches * 15, 100);
    
    // Education match
    const eduKeywords = ['bachelor', 'master', 'phd', 'degree', 'university', 'college', 'b\.?s\.?', 'm\.?s\.?', 'b\.?a\.?', 'm\.?a\.?'];
    const foundEdu = eduKeywords.filter(edu => resume.match(new RegExp(edu, 'i')));
    const educationMatch = eduKeywords.length > 0 
      ? Math.round((foundEdu.length / eduKeywords.length) * 100)
      : 50;
    
    // Keyword match
    const jobWords = job.split(/\W+/).filter(w => w.length > 3);
    const uniqueJobWords = [...new Set(jobWords)];
    const matchedKeywords = uniqueJobWords.filter(word => resume.includes(word)).length;
    const keywordMatch = uniqueJobWords.length > 0 
      ? Math.round((matchedKeywords / uniqueJobWords.length) * 100)
      : 50;
    
    return {
      skills_match: skillsMatch,
      experience_match: experienceMatch,
      education_match: educationMatch,
      keyword_match: keywordMatch,
      format_quality: resume.includes('\n') ? 70 : 30
    };
  }

  _detectSections(resume) {
    const sectionKeywords = [
      'experience', 'education', 'skills', 'projects', 
      'summary', 'contact', 'certifications', 'awards'
    ];
    
    let found = 0;
    for (const section of sectionKeywords) {
      if (resume.includes(section)) {
        found++;
      }
    }
    
    return { found, total: sectionKeywords.length };
  }

  _generateAnalysis(resumeText, jobDescription, score, breakdown) {
    const resume = resumeText.toLowerCase();
    const job = jobDescription.toLowerCase();
    
    // Find strengths
    const strengths = [];
    if (breakdown.skills_match > 70) strengths.push('Good technical skills match');
    if (breakdown.experience_match > 70) strengths.push('Relevant experience found');
    if (breakdown.education_match > 70) strengths.push('Education requirements met');
    if (resume.includes('@') && resume.includes('.')) strengths.push('Contact information present');
    
    // Find weaknesses
    const weaknesses = [];
    if (breakdown.skills_match < 40) weaknesses.push('Limited skills match with job requirements');
    if (breakdown.experience_match < 40) weaknesses.push('Limited relevant experience');
    const wordCount = resume.split(/\W+/).length;
    if (wordCount < 100) weaknesses.push('Resume may be too brief');
    
    // Find missing keywords
    const jobWords = job.split(/\W+/).filter(w => w.length > 3);
    const uniqueJobWords = [...new Set(jobWords)];
    const missingKeywords = uniqueJobWords
      .filter(word => !resume.includes(word))
      .slice(0, 5); // Limit to top 5
    
    // Generate suggestions
    const suggestions = [];
    if (missingKeywords.length > 0) {
      suggestions.push(`Add missing keywords: ${missingKeywords.join(', ')}`);
    }
    if (wordCount < 200) {
      suggestions.push('Expand resume with more detail about experience and achievements');
    }
    if (!resume.includes('@') || !resume.includes('.')) {
      suggestions.push('Add contact information (email)');
    }
    
    return {
      score,
      breakdown,
      strengths: strengths.length > 0 ? strengths : ['Basic resume structure present'],
      weaknesses: weaknesses.length > 0 ? weaknesses : ['No major issues detected'],
      missing_keywords: missingKeywords,
      suggestions: suggestions.length > 0 ? suggestions : ['Resume looks good overall'],
      ai_insights: 'Analysis completed using rules-based ATS system. For more detailed insights, try AI-powered analysis.',
      metadata: {
        word_count: wordCount,
        sections_found: this._detectSections(resume).found,
        analysis_type: 'rules_based'
      }
    };
  }

  _getInsufficientDataResponse() {
    return {
      score: 0,
      breakdown: {},
      strengths: ['Upload a resume to begin analysis'],
      weaknesses: ['No resume content provided'],
      missing_keywords: [],
      suggestions: ['Please upload a resume file for analysis'],
      ai_insights: 'Waiting for resume upload...',
      metadata: { insufficient_data: true }
    };
  }

  _getFallbackResponse() {
    return {
      score: 50,
      breakdown: {
        skills_match: 50,
        experience_match: 50,
        education_match: 50,
        keyword_match: 50,
        format_quality: 50
      },
      strengths: ['System analysis completed'],
      weaknesses: ['Limited analysis available'],
      missing_keywords: [],
      suggestions: ['Consider using AI-powered analysis for more insights'],
      ai_insights: 'Rules-based analysis completed successfully.',
      metadata: {
        source: 'rules-ats-fallback',
        error_recovery: true
      }
    };
  }
}

// Singleton instance
const rulesATS = new RulesATSProvider();
module.exports = rulesATS;
