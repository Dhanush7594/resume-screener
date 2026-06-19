const fs = require('fs/promises');
const path = require('path');
const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const WordExtractor = require('word-extractor');

async function extractText(file) {
  const extension = path.extname(file.originalname).toLowerCase();
  if (!['.pdf', '.doc', '.docx'].includes(extension)) {
    throw new Error(`Unsupported file type: ${extension || 'unknown'}`);
  }
  const buffer = await fs.readFile(file.path);
  if (extension === '.pdf') return (await pdf(buffer)).text;
  if (extension === '.docx') return (await mammoth.extractRawText({ buffer })).value;
  const document = await new WordExtractor().extract(file.path);
  return document.getBody();
}

function candidateName(text, filename) {
  const lines = String(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean).slice(0, 8);
  const likelyName = lines.find((line) => /^[a-z][a-z .'-]{2,50}$/i.test(line) && !/resume|curriculum|email|phone|profile/i.test(line));
  return likelyName || path.basename(filename, path.extname(filename)).replace(/[_-]+/g, ' ');
}

module.exports = { extractText, candidateName };
