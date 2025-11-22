import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import mongoose from 'mongoose';
import multer from 'multer';
import { parse } from 'csv-parse';
import { Client as ESClient } from '@elastic/elasticsearch';
import { createClient as createRedis } from 'redis';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/course_compass';
const esNode = process.env.ELASTICSEARCH_NODE || 'http://localhost:9200';
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const port = process.env.PORT || 4003;

const upload = multer({ storage: multer.memoryStorage() });

const CourseSchema = new mongoose.Schema({
  course_id: String,
  title: String,
  description: String,
  category: String,
  instructor: String,
  duration: String
});

const Course = mongoose.model('Course', CourseSchema);

const es = new ESClient({ node: esNode });
const redis = createRedis({ url: redisUrl });

async function indexCourse(course) {
  await es.index({ index: 'courses', id: course._id.toString(), document: {
    course_id: course.course_id,
    title: course.title,
    description: course.description,
    category: course.category,
    instructor: course.instructor,
    duration: course.duration
  }});
}

async function start() {
  await mongoose.connect(mongoUri);
  await redis.connect();
  try { await es.indices.create({ index: 'courses' }); } catch {}

  app.post('/api/courses/upload', upload.single('file'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'file_required' });
    const rows = [];
    await new Promise((resolve, reject) => {
      parse(req.file.buffer, { columns: true, skip_empty_lines: true }, (err, records) => {
        if (err) return reject(err);
        records.forEach(r => rows.push(r));
        resolve(null);
      });
    });
    const saved = [];
    for (const r of rows) {
      const doc = {
        course_id: r.course_id || r.UniqueID || r.UniqueId || r.unique_id || '',
        title: r.title || r.CourseName || r.course_name || '',
        description: r.description || r.Overview || r.overview || '',
        category: r.category || r.Discipline || r.discipline || '',
        instructor: r.instructor || r.ProfessorName || r.professor || '',
        duration: r.duration || r.Duration || r.duration_months || ''
      };
      const c = await Course.create(doc);
      await indexCourse(c);
      saved.push({ id: c._id.toString(), title: c.title });
    }
    res.json({ inserted: saved.length, items: saved });
  });

  app.get('/api/courses/search', async (req, res) => {
    const { q = '', category = '', instructor = '' } = req.query;
    const key = `search:${q}:${category}:${instructor}`;
    const cached = await redis.get(key);
    if (cached) return res.json(JSON.parse(cached));
    const must = [];
    if (q) must.push({ multi_match: { query: q, fields: ['title^2', 'description'] } });
    if (category) must.push({ match: { category } });
    if (instructor) must.push({ match: { instructor } });
    const resp = await es.search({ index: 'courses', query: must.length ? { bool: { must } } : { match_all: {} }, size: 20 });
    const hits = resp.hits.hits.map(h => ({ id: h._id, ...h._source }));
    const data = { results: hits };
    await redis.set(key, JSON.stringify(data), { EX: 300 });
    res.json(data);
  });

  app.get('/api/courses/:id', async (req, res) => {
    const id = req.params.id;
    const key = `course:${id}`;
    const cached = await redis.get(key);
    if (cached) return res.json(JSON.parse(cached));
    const course = await Course.findById(id);
    if (!course) return res.status(404).json({ error: 'not_found' });
    const data = { id: course._id.toString(), course_id: course.course_id, title: course.title, description: course.description, category: course.category, instructor: course.instructor, duration: course.duration };
    await redis.set(key, JSON.stringify(data), { EX: 600 });
    res.json(data);
  });

  app.listen(port, () => {});
}

start().catch(() => { process.exit(1); });
