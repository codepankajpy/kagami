/**
 * Plagiarism Service - Business logic for plagiarism detection
 */
const nlpService = require('./nlp.service');
const PlagiarismScan = require('../models/PlagiarismScan');

/**
 * Process plagiarism check request
 * @param {string} text - Text to check for plagiarism
 * @param {Object} options - Additional options for processing
 * @returns {Promise<Object>} Processed plagiarism result
 */
const processPlagiarismCheck = async (text, options = {}) => {
  try {
    // Normalize and clean text
    const cleanedText = normalizeText(text);
    
    // Analyze plagiarism using NLP service
    const analysisResult = await nlpService.analyzePlagiarism(cleanedText, options.source_text);

    const resultToFrontend = {
      originalText: text,
      cleanedText: cleanedText,
      ...analysisResult
    };

    // Save to database asynchronously (don't block the request)
    try {
      if (typeof mongoose !== 'undefined' || resultToFrontend.score !== undefined) {
          const scan = new PlagiarismScan({
            originalText: text,
            sourceText: options.source_text || "none",
            score: resultToFrontend.score,
            prediction: resultToFrontend.prediction,
            features: resultToFrontend.features,
            matchedSource: resultToFrontend.matched_source,
            sourcesChecked: resultToFrontend.sources_checked
          });
          scan.save().then(() => console.log(`[BACKEND DATABASE] Successfully inserted scan record into MongoDB`))
                    .catch(e => console.error(`[BACKEND DATABASE] Failed to save scan record`, e));
      }
    } catch (dbErr) {
      console.error(`[BACKEND DATABASE] Error creating record:`, dbErr);
    }

    return resultToFrontend;
  } catch (error) {
    throw new Error(`Plagiarism processing failed: ${error.message}`);
  }
};

/**
 * Batch process multiple texts for plagiarism
 * @param {Array<string>} texts - Array of texts to check
 * @returns {Promise<Array>} Array of results
 */
const batchProcessPlagiarism = async (texts) => {
  if (!Array.isArray(texts) || texts.length === 0) {
    throw new Error('Texts must be a non-empty array');
  }

  const results = await Promise.all(
    texts.map(async (text, index) => {
      try {
        const result = await processPlagiarismCheck(text);
        return { index, success: true, ...result };
      } catch (error) {
        return { index, success: false, error: error.message };
      }
    })
  );

  return results;
};

/**
 * Compare two texts for similarity
 * @param {string} text1 - First text
 * @param {string} text2 - Second text
 * @returns {Promise<Object>} Comparison result
 */
const compareTexts = async (text1, text2) => {
  const cleaned1 = normalizeText(text1);
  const cleaned2 = normalizeText(text2);
  
  const comparisonResult = await nlpService.compareTexts(cleaned1, cleaned2);
  
  return {
    text1: text1,
    text2: text2,
    similarityScore: comparisonResult.similarityScore,
    areSimilar: comparisonResult.areSimilar,
    confidence: comparisonResult.confidence,
    severity: determineSeverity(comparisonResult.similarityScore),
    comparedAt: new Date().toISOString()
  };
};

/**
 * Normalize text for processing
 * @param {string} text - Text to normalize
 * @returns {string} Normalized text
 */
const normalizeText = (text) => {
  if (!text || typeof text !== 'string') {
    throw new Error('Invalid text input');
  }
  
  return text
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s.,!?-]/g, '');
};

/**
 * Apply business rules to analysis results
 * @param {Object} result - Analysis result
 * @param {Object} options - Business rule options
 * @returns {Object} Processed result
 */
const applyBusinessRules = (result, options = {}) => {
  const threshold = options.threshold || 0.75;
  
  return {
    ...result,
    isPlagiarized: result.similarityScore > threshold,
    threshold: threshold
  };
};

/**
 * Determine severity level based on similarity score
 * @param {number} score - Similarity score (0-1)
 * @returns {string} Severity level
 */
const determineSeverity = (score) => {
  if (score >= 0.9) return 'CRITICAL';
  if (score >= 0.75) return 'HIGH';
  if (score >= 0.5) return 'MEDIUM';
  if (score >= 0.25) return 'LOW';
  return 'MINIMAL';
};

/**
 * Generate recommendations based on analysis
 * @param {Object} result - Analysis result
 * @returns {Array<string>} Recommendations
 */
const generateRecommendations = (result) => {
  const recommendations = [];
  
  if (result.isPlagiarized) {
    recommendations.push('Content appears to be plagiarized. Consider rewriting in your own words.');
    
    if (result.similarityScore >= 0.9) {
      recommendations.push('Very high similarity detected. Immediate action required.');
    }
    
    recommendations.push('Add proper citations and references to original sources.');
  } else {
    recommendations.push('Content appears to be original.');
    
    if (result.similarityScore >= 0.5) {
      recommendations.push('Some similarities detected. Consider reviewing for originality.');
    }
  }
  
  return recommendations;
};

/**
 * Get plagiarism statistics for a result
 * @param {Object} result - Plagiarism result
 * @returns {Object} Statistics
 */
const getStatistics = (result) => {
  return {
    similarityPercentage: Math.round(result.similarityScore * 100),
    confidencePercentage: Math.round(result.confidence * 100),
    severity: result.severity,
    isPlagiarized: result.isPlagiarized,
    timestamp: result.analyzedAt
  };
};

module.exports = {
  processPlagiarismCheck,
  batchProcessPlagiarism,
  compareTexts,
  normalizeText,
  determineSeverity,
  generateRecommendations,
  getStatistics
};
