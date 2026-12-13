const express = require('express');
const os = require('os');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const notesRouter = require('./routes/notes');
const authRouter = require('./routes/auth');
const { register, metricsMiddleware } = require('./metrics');

// Chinh sach loc MongoDB query
mongoose.set('sanitizeFilter', true);

const app = express();

// Codespaces/Vercel co proxy phia truoc
app.set('trust proxy', 1);

// Bao ve HTTP headers
app.use(helmet());
app.use(metricsMiddleware);

// Gioi han kich thuoc JSON request
app.use(express.json({
  limit: '100kb'
}));

// Gioi han 20 request trong 15 phut cho API auth
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: 'Ban gui qua nhieu request. Vui long thu lai sau.'
  }
});

app.get('/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;

  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'degraded',
    db: dbUp ? 'up' : 'down',
    uptimeSec: Math.round(process.uptime()),
    version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) || 'local'
  });
});

if (process.env.ENABLE_METRICS === 'true') {
  app.get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });
}

// Dang ky route
app.use('/auth', authLimiter, authRouter);
app.use('/notes', notesRouter);

// API kiem tra server
app.get('/', (req, res) => {
  res.json({
    message: 'Xin chao tu dam may!',
    host: os.hostname(),
    platform: `${os.type()} ${os.release()}`,
    cpus: os.cpus().length,
    memoryGB: Number((os.totalmem() / 1024 ** 3).toFixed(1)),
    uptimeSec: Math.round(os.uptime()),
    time: new Date().toISOString()
  });
});

// Xu ly loi
app.use((err, req, res, next) => {
  console.error(err);

  const clientError =
    ['ValidationError', 'CastError'].includes(err.name) ||
    err.code === 'LIMIT_FILE_SIZE' ||
    err.status === 400;

  res.status(clientError ? 400 : 500).json({
    error: clientError
      ? 'Du lieu gui len khong hop le'
      : 'Loi server'
  });
});

module.exports = app;