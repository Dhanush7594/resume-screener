# Resume Screener

A full-stack resume screening application built with Node.js, Express, MongoDB, and plain HTML/CSS/JavaScript. It parses PDF, DOC, and DOCX resumes, compares them with a job description, and produces an explainable candidate ranking.

## Features

- Upload up to 20 resumes and enter or upload a job description
- Parse PDF, DOC, and DOCX documents
- Score skills (45%), experience (25%), education (10%), and keyword overlap (20%)
- Persist screening sessions and candidate metadata in MongoDB
- Search, sort, preview resumes, and export rankings to CSV/Excel
- Responsive dashboard based on the supplied HTML/CSS design

## Setup

1. Install Node.js 18 or newer and MongoDB.
2. Copy `.env.example` to `.env` and update `MONGODB_URI` if needed.
3. Install and run:

```bash
npm install
npm start
```

Open `http://localhost:3000`.

For MongoDB Atlas, use the Atlas connection string as `MONGODB_URI` and allow the deployment server's IP address.

## Architecture

- `public/`: supplied frontend design plus client-side upload and results logic
- `server.js`: Express API, file upload handling, spreadsheet export, and resume preview
- `models/`: MongoDB/Mongoose schemas
- `services/parser.js`: document text extraction and candidate-name detection
- `services/scoring.js`: deterministic weighted scoring engine
- `uploads/`: locally stored resume files (use object storage such as S3 for multi-instance production deployment)

## Scoring assumptions

Scores are deterministic and intended for initial prioritization, not automatic hiring decisions. The engine only scores evidence present in the resume text. Skill matching uses a curated technology vocabulary, experience uses detected year requirements, education compares the requested and detected level, and keyword similarity measures job-description term coverage.

## Deployment

Deploy the Node.js service to Render, Railway, or a similar persistent server and connect MongoDB Atlas. Set `MONGODB_URI` and `PORT` in the host's environment settings. Because uploaded resumes are stored on local disk, production deployments should use a persistent disk or replace local storage with S3/Cloudinary.
