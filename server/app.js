const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const publicRoutes = require('./routes/publicRoutes');
const facultySessionRoutes = require('./routes/facultySessionRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

// Trust first reverse proxy (Render, Vercel, Nginx) so express-rate-limit reads X-Forwarded-For accurately
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: env.clientOrigin.split(',').map((o) => o.trim().replace(/\/+$/, '')),
    credentials: true,
    exposedHeaders: ['Content-Disposition'],
  })
);

if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'faculty-achievement-portal-api' });
});

// Note: Uploaded files are NEVER served statically; they are strictly served
// through authenticated /api/faculty/documents/:id/download or /api/admin/documents/:id
app.use('/api/public', publicRoutes);
app.use('/api/faculty', facultySessionRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

