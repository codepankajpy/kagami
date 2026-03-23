import mongoose from "mongoose";

const resultSchema = new mongoose.Schema({
  documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
  comparedWith: String,
  similarityPercentage: Number,
  matchedContent: String,
  checkedAt: { type: Date, default: Date.now }
});

export default mongoose.model("Result", resultSchema);