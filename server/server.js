/**
 * Campus Guard — Campus Information, Incident Reporting & Community
 * Engagement Platform.
 *
 * Express + MongoDB API (refactored from the Urban Mobility / AlertCycle
 * safety platform). A single CampusPost collection backs reports, events,
 * notices, lost & found and maintenance, surfaced on an interactive campus
 * map with real-time Socket.IO updates.
 */
const http = require('http');
const express = require('express');
const { Server: SocketIOServer } = require('socket.io');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const eventRoutes = require('./routes/events');
const noticeRoutes = require('./routes/notices');
const lostFoundRoutes = require('./routes/lostfound');
const campusRoutes = require('./routes/campus');
const instagramRoutes = require('./routes/instagram');
const configRoutes = require('./routes/config');
const adminRoutes = require('./routes/admin');
const errorHandler = require('./middleware/errorHandler');

// ---------------------------------------------------------------------------
// CORS / origin helpers (reused from the original platform).
//
// Accepted CLIENT_URL patterns:
//   - Literal origin:        https://campus-guard.example.com
//   - Name-pinned wildcard:  *.vercel.app  (matches any single-label subdomain)
//   - Open (dev only):       *
//
// When CLIENT_URL is unset the server is CLOSED to all cross-origin requests.
// ---------------------------------------------------------------------------
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

function matchesOrigin(origin) {
  for (const entry of allowedOrigins) {
    if (entry === '*') return true;
    if (entry === origin) return true;
    if (entry.startsWith('*.')) {
      const suffix = entry.slice(1); // ".vercel.app"
      try {
        const hostname = new URL(origin).hostname;
        if (hostname.endsWith(suffix) && hostname.length > suffix.length)
          return true;
      } catch {
        /* invalid origin URL — deny */
      }
    }
  }
  return false;
}

function originCallback(origin, cb) {
  if (!origin) return cb(null, true); // same-origin / server-to-server
  if (!allowedOrigins.length)
    return cb(new Error('CORS: CLIENT_URL is not configured'));
  if (matchesOrigin(origin)) return cb(null, true);
  return cb(new Error(`CORS: origin ${origin} not allowed`));
}

// ---------------------------------------------------------------------------
// App + HTTP server + Socket.IO
// ---------------------------------------------------------------------------
const app = express();
const httpServer = http.createServer(app);

// Real-time post broadcasts — same origin policy as REST CORS.
const io = new SocketIOServer(httpServer, {
  cors: { origin: originCallback, credentials: true },
});
app.set('io', io);
io.on('connection', (socket) => {
  socket.emit('welcome', { app: 'Campus Guard' });
});

connectDB();

app.set('trust proxy', 1);

app.use(cors({ origin: originCallback, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Serve uploaded images statically.
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ---------------------------------------------------------------------------
// Health checks — mounted before the rate limiter so probes never 429.
// ---------------------------------------------------------------------------
const mongoose = require('mongoose');
function healthBody() {
  const dbUp = mongoose.connection.readyState === 1;
  return {
    dbUp,
    payload: {
      status: dbUp ? 'ok' : 'degraded',
      app: 'Campus Guard',
      db: dbUp ? 'up' : 'down',
      timestamp: new Date().toISOString(),
    },
  };
}
app.get('/api/health', (_req, res) => res.status(200).json(healthBody().payload));
app.get('/api/health/ready', (_req, res) => {
  const { dbUp, payload } = healthBody();
  res.status(dbUp ? 200 : 503).json(payload);
});

// Rate limiting on the API.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api', apiLimiter);

// ---------------------------------------------------------------------------
// API routes
// ---------------------------------------------------------------------------
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/notices', noticeRoutes);
app.use('/api/lost-found', lostFoundRoutes);
app.use('/api/campus', campusRoutes);
app.use('/api/instagram', instagramRoutes);
app.use('/api/config', configRoutes);
app.use('/api/admin', adminRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(
    `Campus Guard API running on port ${PORT} in ${
      process.env.NODE_ENV || 'development'
    } mode`
  );
});

module.exports = app;
