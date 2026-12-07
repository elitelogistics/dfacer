import { Router } from 'express';
import { config } from '../config/env.js';

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    name: 'DNYF Facer API',
    version: 'v1',
    status: 'operational',
    authentication: 'supabase-access-token',
    faceProcessing: 'local-first',
    mediaGateway: {
      provider: 'MediaMTX',
      authentication: config.mediaAuthEnabled ? 'enabled' : 'disabled',
      protocols: ['RTMP', 'WebRTC', 'WHIP', 'WHEP', 'RTSP', 'SRT', 'HLS'],
      paths: {
        ingest: 'live/{streamName}',
        processedOutput: 'processed/{streamName}'
      }
    },
    capabilities: [
      'health-monitoring',
      'session-metadata',
      'media-stream-authorization',
      'obs-ingest',
      'external-stream-ingest',
      'processed-stream-distribution'
    ],
    endpoints: {
      health: '/health',
      readiness: '/health/ready',
      api: '/api/v1',
      mediaAuth: '/api/v1/media/auth',
      authMe: '/api/v1/auth/me',
      sessions: '/api/v1/sessions'
    }
  });
});

export default router;
