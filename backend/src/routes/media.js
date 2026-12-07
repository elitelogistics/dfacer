import { Router } from 'express';
import { timingSafeEqual } from 'node:crypto';
import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-8',
  legacyHeaders: false
});

function safeEqual(received, expected) {
  if (typeof received !== 'string' || typeof expected !== 'string') {
    return false;
  }

  const a = Buffer.from(received);
  const b = Buffer.from(expected);

  return a.length === b.length && timingSafeEqual(a, b);
}

function getCredentials(body) {
  let username = body.user || '';
  let password = body.password || '';

  if (!password && typeof body.token === 'string') {
    const separator = body.token.indexOf(':');

    if (separator > 0) {
      username = body.token.slice(0, separator);
      password = body.token.slice(separator + 1);
    }
  }

  return { username, password };
}

router.post('/auth', authLimiter, (req, res) => {
  if (!config.mediaAuthEnabled) {
    return res.status(503).json({
      error: 'MEDIA_AUTH_DISABLED'
    });
  }

  const body = req.body || {};
  const action = body.action;
  const streamPath = body.path;

  if (
    typeof streamPath !== 'string' ||
    !/^(live|processed)\/[A-Za-z0-9_-]{1,64}$/.test(streamPath)
  ) {
    return res.status(403).json({ error: 'STREAM_PATH_DENIED' });
  }

  const { username, password } = getCredentials(body);

  const publishAuthorized =
    action === 'publish' &&
    safeEqual(username, config.mediaPublishUser) &&
    safeEqual(password, config.mediaPublishPassword);

  const readAuthorized =
    ['read', 'playback'].includes(action) &&
    safeEqual(username, config.mediaReadUser) &&
    safeEqual(password, config.mediaReadPassword);

  if (!publishAuthorized && !readAuthorized) {
    return res.status(401).json({ error: 'STREAM_AUTH_FAILED' });
  }

  return res.sendStatus(200);
});

export default router;
