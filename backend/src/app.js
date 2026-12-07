import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';

import { config } from './config/env.js';
import healthRouter from './routes/health.js';
import v1Router from './routes/v1.js';
import mediaRouter from './routes/media.js';
import authRouter from './routes/auth.js';
import sessionsRouter from './routes/sessions.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', config.trustProxyHops);

app.use(helmet());

app.use(cors({
  origin(origin, callback) {
    if (!origin || config.frontendOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  maxAge: 600
}));

app.use(express.json({ limit: '32kb' }));

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: req => req.path.startsWith('/api/v1/media/auth')
}));

app.get('/', (_req, res) => {
  res.json({
    service: 'DNYF Facer API',
    version: '1.0.0',
    documentation: '/api/v1'
  });
});

app.use('/health', healthRouter);
app.use('/api/v1/media', mediaRouter);
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/sessions', sessionsRouter);
app.use('/api/v1', v1Router);

app.use((_req, res) => {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: 'The requested endpoint does not exist.'
  });
});

app.use((err, _req, res, _next) => {
  console.error('API error:', err.message);

  res.status(err.status || 500).json({
    error: 'INTERNAL_ERROR',
    message: 'The server could not complete this request.'
  });
});

export default app;
