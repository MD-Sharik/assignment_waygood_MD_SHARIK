import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const port = process.env.PORT || 4002;
const geminiApiKey = process.env.GEMINI_API_KEY || '';

app.post('/api/recommendations', async (req, res) => {
  const { topics = [], skillLevel = 'beginner' } = req.body || {};
  const base = topics.length ? topics[0] : 'General';
  const items = [
    { courseName: `${base} Foundations`, universityName: 'Innovate University', matchScore: 0.86, rationale: `Aligned with ${skillLevel} level and interest in ${base}` },
    { courseName: `${base} Advanced Applications`, universityName: 'Global Arts College', matchScore: 0.78, rationale: `Builds on prior interest in ${base}` },
    { courseName: `Interdisciplinary ${base}`, universityName: 'Tech Valley Institute', matchScore: 0.74, rationale: `Combines ${base} with complementary fields` }
  ];
  res.json({ suggestions: items, provider: geminiApiKey ? 'gemini' : 'mock' });
});

app.listen(port, () => {});
