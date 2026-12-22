const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const AppError = require('./utils/AppError');
const errorHandler = require('./middleware/error.middleware');
const authRoutes = require('./routes/auth.routes');
const runbookRoutes = require('./routes/runbook.routes');
const postmortemRoutes = require('./routes/postmortem.routes');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: { status: 'ok' },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/runbooks', runbookRoutes);
app.use('/api/postmortems', postmortemRoutes);

app.use((req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
});

app.use(errorHandler);

module.exports = app;
