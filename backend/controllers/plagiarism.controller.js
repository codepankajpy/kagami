const nlpService = require('../services/nlp.service');
const plagiarismService = require('../services/plagiarism.service');

/**
 * Handle plagiarism check requests
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const checkPlagiarism = async (req, res) => {
  try {
    const { text, threshold, source_text } = req.body;
    
    console.log(`\n===========================================`);
    console.log(`[BACKEND API] Received Plagiarism Check Request`);
    console.log(`[BACKEND API] Text length: ${text ? text.length : 0} characters`);
    if (source_text && source_text.length > 0) {
      console.log(`[BACKEND API] Custom source text provided: ${source_text.length} characters`);
    }

    // Validate input
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Text input is required and must be a non-empty string'
      });
    }

    // Process plagiarism check with business logic
    console.log(`[BACKEND API] Processing logic via Plagiarism Service...`);
    const result = await plagiarismService.processPlagiarismCheck(text, { threshold, source_text });

    // Return similarity score
    console.log(`[BACKEND API] Returning Result to Frontend. Status: 200 OK`);
    console.log(`===========================================\n`);
    return res.status(200).json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Error in checkPlagiarism controller:', error);
    return res.status(500).json({
      success: false,
      error: 'An error occurred while checking plagiarism',
      message: error.message
    });
  }
};

/**
 * Handle batch plagiarism check requests
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const batchCheckPlagiarism = async (req, res) => {
  try {
    const { texts } = req.body;

    // Validate input
    if (!Array.isArray(texts) || texts.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Texts must be a non-empty array'
      });
    }

    if (texts.length > 50) {
      return res.status(400).json({
        success: false,
        error: 'Maximum 50 texts allowed per batch request'
      });
    }

    // Process batch
    const results = await plagiarismService.batchProcessPlagiarism(texts);

    return res.status(200).json({
      success: true,
      data: {
        total: texts.length,
        results: results
      }
    });

  } catch (error) {
    console.error('Error in batchCheckPlagiarism controller:', error);
    return res.status(500).json({
      success: false,
      error: 'An error occurred while processing batch plagiarism check',
      message: error.message
    });
  }
};

/**
 * Handle text comparison requests
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const compareTexts = async (req, res) => {
  try {
    const { text1, text2 } = req.body;

    // Validate inputs
    if (!text1 || typeof text1 !== 'string' || text1.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'text1 is required and must be a non-empty string'
      });
    }

    if (!text2 || typeof text2 !== 'string' || text2.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'text2 is required and must be a non-empty string'
      });
    }

    // Compare texts
    const result = await plagiarismService.compareTexts(text1, text2);

    return res.status(200).json({
      success: true,
      data: result
    });

  } catch (error) {
    console.error('Error in compareTexts controller:', error);
    return res.status(500).json({
      success: false,
      error: 'An error occurred while comparing texts',
      message: error.message
    });
  }
};

/**
 * Health check for plagiarism service
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const healthCheck = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      service: 'plagiarism-detection',
      status: 'operational',
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      service: 'plagiarism-detection',
      status: 'error',
      message: error.message
    });
  }
};

module.exports = {
  checkPlagiarism,
  batchCheckPlagiarism,
  compareTexts,
  healthCheck
};
