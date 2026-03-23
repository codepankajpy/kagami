/**
 * Validation Middleware for Plagiarism API
 */

/**
 * Validate single text input
 * Checks text field for proper type and length constraints
 */
const validateTextInput = (req, res, next) => {
  const { text } = req.body;

  // Check if text exists
  if (!text) {
    return res.status(400).json({
      success: false,
      error: 'Text input is required'
    });
  }

  // Validate text type
  if (typeof text !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Text must be a string'
    });
  }

  // Validate text is not empty after trimming
  if (text.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Text cannot be empty or contain only whitespace'
    });
  }

  // Validate minimum length (at least 10 characters)
  if (text.trim().length < 10) {
    return res.status(400).json({
      success: false,
      error: 'Text must be at least 10 characters long'
    });
  }

  // Validate maximum length (100,000 characters)
  if (text.length > 100000) {
    return res.status(400).json({
      success: false,
      error: 'Text exceeds maximum length of 100,000 characters'
    });
  }

  // Attach cleaned text to request for downstream use
  req.validatedText = text.trim();
  
  next();
};

/**
 * Validate batch text input
 * Checks texts array for proper type and length constraints
 */
const validateBatchTextInput = (req, res, next) => {
  const { texts } = req.body;

  // Check if texts exists
  if (!texts) {
    return res.status(400).json({
      success: false,
      error: 'Texts array is required'
    });
  }

  // Validate texts is an array
  if (!Array.isArray(texts)) {
    return res.status(400).json({
      success: false,
      error: 'Texts must be an array'
    });
  }

  // Validate array is not empty
  if (texts.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Texts array cannot be empty'
    });
  }

  // Validate maximum batch size
  if (texts.length > 50) {
    return res.status(400).json({
      success: false,
      error: 'Maximum 50 texts allowed per batch request'
    });
  }

  // Validate each text in the array
  for (let i = 0; i < texts.length; i++) {
    const text = texts[i];

    if (typeof text !== 'string') {
      return res.status(400).json({
        success: false,
        error: `Text at index ${i} must be a string`
      });
    }

    if (text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: `Text at index ${i} cannot be empty`
      });
    }

    if (text.trim().length < 10) {
      return res.status(400).json({
        success: false,
        error: `Text at index ${i} must be at least 10 characters long`
      });
    }

    if (text.length > 100000) {
      return res.status(400).json({
        success: false,
        error: `Text at index ${i} exceeds maximum length of 100,000 characters`
      });
    }
  }

  // Attach cleaned texts to request
  req.validatedTexts = texts.map(t => t.trim());
  
  next();
};

/**
 * Validate text comparison input
 * Checks both text1 and text2 for proper type and length constraints
 */
const validateCompareTextInput = (req, res, next) => {
  const { text1, text2 } = req.body;

  // Validate text1
  if (!text1) {
    return res.status(400).json({
      success: false,
      error: 'text1 is required'
    });
  }

  if (typeof text1 !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'text1 must be a string'
    });
  }

  if (text1.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: 'text1 cannot be empty'
    });
  }

  if (text1.trim().length < 10) {
    return res.status(400).json({
      success: false,
      error: 'text1 must be at least 10 characters long'
    });
  }

  if (text1.length > 100000) {
    return res.status(400).json({
      success: false,
      error: 'text1 exceeds maximum length of 100,000 characters'
    });
  }

  // Validate text2
  if (!text2) {
    return res.status(400).json({
      success: false,
      error: 'text2 is required'
    });
  }

  if (typeof text2 !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'text2 must be a string'
    });
  }

  if (text2.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: 'text2 cannot be empty'
    });
  }

  if (text2.trim().length < 10) {
    return res.status(400).json({
      success: false,
      error: 'text2 must be at least 10 characters long'
    });
  }

  if (text2.length > 100000) {
    return res.status(400).json({
      success: false,
      error: 'text2 exceeds maximum length of 100,000 characters'
    });
  }

  // Attach cleaned texts to request
  req.validatedText1 = text1.trim();
  req.validatedText2 = text2.trim();
  
  next();
};

/**
 * Validate content type is JSON
 */
const validateContentType = (req, res, next) => {
  const contentType = req.get('Content-Type');
  
  if (!contentType || !contentType.includes('application/json')) {
    return res.status(415).json({
      success: false,
      error: 'Content-Type must be application/json'
    });
  }
  
  next();
};

module.exports = {
  validateTextInput,
  validateBatchTextInput,
  validateCompareTextInput,
  validateContentType
};
