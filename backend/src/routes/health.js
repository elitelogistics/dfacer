import { Router } from 'express';
import { config } from '../config/env.js';
import { supabaseAdmin } from '../lib/supabaseAdmin.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'dnyf-facer-api',
    version: '1.0.0',
    environment: config.nodeEnv,
    supabaseConfigured: Boolean(supabaseAdmin && config.supabasePublishableKey),
    timestamp: new Date().toISOString()
  });
});

router.get('/ready', (_req, res) => {
  const ready = Boolean(supabaseAdmin && config.supabasePublishableKey);

  res.status(ready ? 200 : 503).json({
    status: ready ? 'configured' : 'awaiting-configuration',
    supabaseConfigured: ready
  });
});

export default router;
