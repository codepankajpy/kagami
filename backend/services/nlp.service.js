/**
 * NLP Service - Placeholder for plagiarism detection
 * This is a mock implementation. Replace with actual NLP logic later.
 */

/**
 * Analyze text for plagiarism
 * @param {string} text - Text to analyze
 * @returns {Promise<Object>} Plagiarism analysis result
 */
const analyzePlagiarism = async (text, sourceText = undefined) => {
  try {
    console.log(`[BACKEND NLP SERVICE] Forwarding extraction request to Python Model Engine (port 5001)...`);
    const fetchFn = (typeof fetch !== 'undefined') ? fetch : (await import('node-fetch')).default;
    const response = await fetchFn('http://localhost:5001/predict', {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        ...(sourceText ? { source_text: sourceText } : {})
      })
    });

    if (!response.ok) {
      console.error(`[BACKEND NLP SERVICE] Model generated an error status: ${response.status}`);
      throw new Error(`Model server returned an error: ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`[BACKEND NLP SERVICE] Python Model processed successfully. Score: ${data.score}%`);
    return data;
  } catch (error) {
    console.error("Error communicating with Python model:", error);
    throw error;
  }
};

/**
 * Compare two texts for similarity
 * @param {string} text1 - First text
 * @param {string} text2 - Second text
 * @returns {Promise<Object>} Comparison result
 */
const compareTexts = async (text1, text2) => {
  // Placeholder for text comparison logic
  await new Promise(resolve => setTimeout(resolve, 100));
  
  const mockScore = Math.random();
  
  return {
    similarityScore: parseFloat(mockScore.toFixed(2)),
    areSimilar: mockScore > 0.7,
    confidence: parseFloat((0.8 + Math.random() * 0.2).toFixed(2))
  };
};

module.exports = {
  analyzePlagiarism,
  compareTexts
};
