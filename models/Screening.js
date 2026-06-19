const mongoose = require('mongoose');

const candidateSchema = new mongoose.Schema({
  name: { type: String, required: true },
  originalName: { type: String, required: true },
  storedName: { type: String, required: true },
  mimeType: String,
  score: { type: Number, min: 0, max: 100, required: true },
  matchedSkills: [String],
  missingSkills: [String],
  factors: {
    skills: Number,
    experience: Number,
    education: Number,
    keywords: Number
  },
  summary: String
}, { timestamps: true });

const screeningSchema = new mongoose.Schema({
  jobDescription: { type: String, required: true },
  candidates: [candidateSchema]
}, { timestamps: true });

module.exports = mongoose.model('Screening', screeningSchema);
