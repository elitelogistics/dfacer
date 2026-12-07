import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

const sessionSchema = z.object({
  client_version: z.string().max(128).nullable().optional(),
  processing_mode: z.enum(['local', 'server']).default('local'),
  duration_ms: z.number().int().min(0).max(2147483647).nullable().optional(),
  frames_processed: z.number().int().min(0).max(2147483647).nullable().optional(),
  upload_consent: z.boolean().default(false)
}).strict();

const sessionFields =
  'id, client_version, processing_mode, duration_ms, frames_processed, upload_consent, created_at, expires_at';

router.use(requireAuth);

// Create a session owned by the authenticated user.
router.post('/', async (req, res) => {
  const parsed = sessionSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'Invalid session metadata.',
      issues: parsed.error.issues.map(issue => ({
        field: issue.path.join('.'),
        message: issue.message
      }))
    });
  }

  try {
    const { data, error } = await req.supabase
      .from('analysis_sessions')
      .insert({
        ...parsed.data,
        user_id: req.authUser.id
      })
      .select(sessionFields)
      .single();

    if (error) throw error;

    return res.status(201).json({ session: data });
  } catch (error) {
    console.error('Session creation failed:', error.message);
    return res.status(503).json({
      error: 'SESSION_SERVICE_UNAVAILABLE',
      message: 'Could not create the session.'
    });
  }
});

// List only sessions visible to the authenticated user through RLS.
router.get('/', async (req, res) => {
  try {
    const { data, error } = await req.supabase
      .from('analysis_sessions')
      .select(sessionFields)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) throw error;

    return res.json({
      sessions: data,
      limit: 50
    });
  } catch (error) {
    console.error('Session listing failed:', error.message);
    return res.status(503).json({
      error: 'SESSION_SERVICE_UNAVAILABLE',
      message: 'Could not retrieve sessions.'
    });
  }
});

// Retrieve one session. RLS prevents access to another user's row.
router.get('/:id', async (req, res) => {
  const id = z.string().uuid().safeParse(req.params.id);

  if (!id.success) {
    return res.status(400).json({
      error: 'INVALID_SESSION_ID',
      message: 'A valid session UUID is required.'
    });
  }

  try {
    const { data, error } = await req.supabase
      .from('analysis_sessions')
      .select(sessionFields)
      .eq('id', id.data)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: 'SESSION_NOT_FOUND',
        message: 'The session does not exist.'
      });
    }

    return res.json({ session: data });
  } catch (error) {
    console.error('Session retrieval failed:', error.message);
    return res.status(503).json({
      error: 'SESSION_SERVICE_UNAVAILABLE',
      message: 'Could not retrieve the session.'
    });
  }
});

// Delete only a session visible to the authenticated user through RLS.
router.delete('/:id', async (req, res) => {
  const id = z.string().uuid().safeParse(req.params.id);

  if (!id.success) {
    return res.status(400).json({
      error: 'INVALID_SESSION_ID',
      message: 'A valid session UUID is required.'
    });
  }

  try {
    const { data, error } = await req.supabase
      .from('analysis_sessions')
      .delete()
      .eq('id', id.data)
      .select('id')
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: 'SESSION_NOT_FOUND',
        message: 'The session does not exist.'
      });
    }

    return res.json({
      deleted: true,
      id: data.id
    });
  } catch (error) {
    console.error('Session deletion failed:', error.message);
    return res.status(503).json({
      error: 'SESSION_SERVICE_UNAVAILABLE',
      message: 'Could not delete the session.'
    });
  }
});

export default router;
