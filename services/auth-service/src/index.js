import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/course_compass';
const jwtSecret = process.env.JWT_SECRET || 'dev_secret_change_me';
const port = process.env.PORT || 4001;

const adminSchema = new mongoose.Schema({
  email: { type: String, unique: true, required: true },
  passwordHash: { type: String, required: true },
  role: { type: String, default: 'admin' }
});

const Admin = mongoose.model('Admin', adminSchema);

async function start() {
  await mongoose.connect(mongoUri);

  app.post('/auth/signup', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) return res.status(400).json({ error: 'email and password required' });
      const existing = await Admin.findOne({ email });
      if (existing) return res.status(409).json({ error: 'email already exists' });
      const passwordHash = await bcrypt.hash(password, 10);
      const admin = await Admin.create({ email, passwordHash, role: 'admin' });
      res.status(201).json({ id: admin._id, email: admin.email });
    } catch (e) {
      res.status(500).json({ error: 'signup_failed' });
    }
  });

  app.post('/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) return res.status(400).json({ error: 'email and password required' });
      const admin = await Admin.findOne({ email });
      if (!admin) return res.status(401).json({ error: 'invalid_credentials' });
      const ok = await bcrypt.compare(password, admin.passwordHash);
      if (!ok) return res.status(401).json({ error: 'invalid_credentials' });
      const token = jwt.sign({ sub: admin._id.toString(), role: admin.role, email: admin.email }, jwtSecret, { expiresIn: '1h' });
      res.json({ token });
    } catch (e) {
      res.status(500).json({ error: 'login_failed' });
    }
  });

  function auth(req, res, next) {
    const header = req.headers.authorization || '';
    const parts = header.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') return res.status(401).json({ error: 'missing_token' });
    try {
      const payload = jwt.verify(parts[1], jwtSecret);
      req.user = payload;
      next();
    } catch (e) {
      res.status(401).json({ error: 'invalid_token' });
    }
  }

  app.get('/admin/ping', auth, (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
    res.json({ ok: true, email: req.user.email });
  });

  app.listen(port, () => {});
}

start().catch(() => {
  process.exit(1);
});
