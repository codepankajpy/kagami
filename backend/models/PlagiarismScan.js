const mongoose = require('mongoose');

const PlagiarismScanSchema = new mongoose.Schema({
  originalText: {
    type: String,
    required: true
  },
  sourceText: {
    type: String,
    default: "none"
  },
  score: {
    type: Number,
    required: true
  },
  prediction: {
    type: Number
  },
  features: {
    c_1: Number,
    c_5: Number,
    lcs_word: Number
  },
  matchedSource: {
    type: String
  },
  sourcesChecked: {
    type: Number
  },
  analyzedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('PlagiarismScan', PlagiarismScanSchema);
