require('dotenv').config();

const fs = require('fs');
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const Screening = require('./models/Screening');
const { extractText, candidateName } = require('./services/parser');
const { scoreResume } = require('./services/scoring');

const app = express();
const PORT = process.env.PORT || 3000;
const uploadDirectory = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDirectory,
  filename: (_request, file, callback) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    callback(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 21 },
  fileFilter: (_request, file, callback) => {
    callback(null, ['.pdf', '.doc', '.docx'].includes(path.extname(file.originalname).toLowerCase()));
  }
});

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' });
});

app.post('/api/screenings', upload.fields([{ name: 'resumes', maxCount: 20 }, { name: 'jdFile', maxCount: 1 }]), async (request, response, next) => {
  try {
    const resumes = request.files?.resumes || [];
    let jobDescription = String(request.body.jobDescription || '').trim();
    const jdFile = request.files?.jdFile?.[0];

    if (jdFile) jobDescription = `${jobDescription}\n${await extractText(jdFile)}`.trim();
    if (!resumes.length) return response.status(400).json({ message: 'Upload at least one resume.' });
    if (!jobDescription) return response.status(400).json({ message: 'Enter or upload a job description.' });

    const candidates = [];
    for (const file of resumes) {
      const text = await extractText(file);
      if (!text.trim()) throw new Error(`No readable text was found in ${file.originalname}.`);
      candidates.push({
        name: candidateName(text, file.originalname),
        originalName: file.originalname,
        storedName: file.filename,
        mimeType: file.mimetype,
        ...scoreResume(text, jobDescription)
      });
    }

    candidates.sort((a, b) => b.score - a.score);
    const screening = await Screening.create({ jobDescription, candidates });
    if (jdFile) fs.unlink(jdFile.path, () => {});
    response.status(201).json({ id: screening.id, candidates: screening.candidates });
  } catch (error) {
    next(error);
  }
});

app.get('/api/screenings/:id', async (request, response, next) => {
  try {
    const screening = await Screening.findById(request.params.id).lean();
    if (!screening) return response.status(404).json({ message: 'Screening not found.' });
    response.json(screening);
  } catch (error) {
    next(error);
  }
});

app.get('/api/screenings/:id/export', async (request, response, next) => {
  try {
    const screening = await Screening.findById(request.params.id).lean();
    if (!screening) return response.status(404).json({ message: 'Screening not found.' });
    const escapeCsv = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const headers = ['Rank', 'Candidate', 'File', 'Score', 'Matching Skills', 'Missing Skills', 'Skills Score', 'Experience Score', 'Education Score', 'Keyword Score'];
    const rows = screening.candidates.map((candidate, index) => [
      index + 1, candidate.name, candidate.originalName, candidate.score,
      candidate.matchedSkills.join(', '), candidate.missingSkills.join(', '),
      candidate.factors.skills, candidate.factors.experience,
      candidate.factors.education, candidate.factors.keywords
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
    response.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="candidate-rankings.csv"'
    });
    response.send(`\uFEFF${csv}`);
  } catch (error) {
    next(error);
  }
});

app.get('/api/screenings/:screeningId/candidates/:candidateId/resume', async (request, response, next) => {
  try {
    const screening = await Screening.findById(request.params.screeningId);
    const candidate = screening?.candidates.id(request.params.candidateId);
    if (!candidate) return response.status(404).json({ message: 'Resume not found.' });
    response.type(candidate.mimeType || 'application/octet-stream');
    response.set('Content-Disposition', `inline; filename="${candidate.originalName.replace(/"/g, '')}"`);
    response.sendFile(path.join(uploadDirectory, candidate.storedName));
  } catch (error) {
    next(error);
  }
});

app.use((error, _request, response, _next) => {
  console.error(error);
  if (error instanceof multer.MulterError) return response.status(400).json({ message: error.message });
  response.status(500).json({ message: error.message || 'Something went wrong while processing the files.' });
});

async function start() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/resume_screener');
  app.listen(PORT, () => console.log(`Resume Screener is running at http://localhost:${PORT}`));
}

if (require.main === module) {
  start().catch((error) => {
    console.error('Unable to start the application:', error.message);
    process.exit(1);
  });
}

module.exports = app;
