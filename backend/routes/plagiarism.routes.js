const express = require('express');
const router = express.Router();
const plagiarismController = require('../controllers/plagiarism.controller');
const { 
  validateTextInput, 
  validateBatchTextInput, 
  validateCompareTextInput,
  validateContentType 
} = require('../middleware/validation.middleware');

/**
 * Plagiarism Detection Routes
 * All POST routes use validation middleware
 */

// POST /api/check-plagiarism - Check single text for plagiarism
router.post(
  '/check-plagiarism', 
  validateContentType,
  validateTextInput, 
  plagiarismController.checkPlagiarism
);

// POST /api/plagiarism/batch - Batch process multiple texts
router.post(
  '/plagiarism/batch', 
  validateContentType,
  validateBatchTextInput, 
  plagiarismController.batchCheckPlagiarism
);

// POST /api/plagiarism/compare - Compare two texts for similarity
router.post(
  '/plagiarism/compare', 
  validateContentType,
  validateCompareTextInput, 
  plagiarismController.compareTexts
);

// GET /api/plagiarism/health - Health check for plagiarism service
router.get('/plagiarism/health', plagiarismController.healthCheck);

module.exports = router;
