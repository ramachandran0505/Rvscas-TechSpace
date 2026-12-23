const path = require('node:path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '.env.local') });
dotenv.config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const api = require('./routes/api');

const app = express();

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and set it.');
  process.exit(1);
}

app.set('trust proxy', 1);
app.use(helmet());
const DEFAULT_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'https://mcatechspace.in',
  'https://www.mcatechspace.in',
  'https://rvscas-dev-sphere.vercel.app',
  'https://rvscasmcafsd2k25.in',
  'https://www.rvscasmcafsd2k25.in',
];
const envOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);
const origins = Array.from(new Set([...DEFAULT_ORIGINS, ...envOrigins]));
app.use(cors({ origin: origins }));
app.use(express.json({ limit: '100kb' }));

app.get('/', (req, res) => res.json({ name: 'RVSCAS Tech Space API', ok: true }));
app.use('/api', api);

app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON payload' });
  if (err.name === 'ValidationError') return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid value' });
  if (err.code === 11000) return res.status(409).json({ message: 'Record already exists' });
  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
});

async function start(uri) {
  const mongoUri = uri || process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI is missing. Copy .env.example to .env and set it.');
  }
  await mongoose.connect(mongoUri);
  console.log('MongoDB connected');
  const port = process.env.PORT || 5001;
  return app.listen(port, () => console.log(`Tech Space API running on port ${port}`));
}

if (require.main === module) {
  start()
    .then((server) => {
      const shutdown = () => {
        server.close(() => {
          mongoose.connection.close(false).finally(() => process.exit(0));
        });
      };
      process.once('SIGTERM', shutdown);
      process.once('SIGINT', shutdown);
    })
    .catch((e) => { console.error('Failed to start:', e.message); process.exit(1); });
}

module.exports = { app, start };
