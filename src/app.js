const express = require('express');
const path = require('path');
const rateLimit = require('express-rate-limit');

const accountsRouter = require('./routes/accounts');
const contentRouter = require('./routes/content');
const campaignsRouter = require('./routes/campaigns');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Rate limit all requests (100 req / 15 min per IP)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// Serve static frontend
app.use(express.static(path.join(__dirname, '..', 'public')));

// API routes
app.use('/api/accounts', accountsRouter);
app.use('/api/content', contentRouter);
app.use('/api/campaigns', campaignsRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Catch-all: serve frontend for client-side routing
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

module.exports = app;
