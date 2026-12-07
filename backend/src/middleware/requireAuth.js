import { config } from '../config/env.js';
import { supabaseAdmin } from '../lib/supabaseAdmin.js';
import { createUserSupabaseClient } from '../lib/supabaseUser.js';

export async function requireAuth(req, res, next) {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+([A-Za-z0-9._~-]+)$/i);

  if (!match || match[1].length > 8192) {
    return res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'A valid Bearer access token is required.'
    });
  }

  if (!supabaseAdmin || !config.supabasePublishableKey) {
    return res.status(503).json({
      error: 'AUTH_UNAVAILABLE',
      message: 'Authentication service is not configured.'
    });
  }

  try {
    const accessToken = match[1];
    const { data, error } = await supabaseAdmin.auth.getUser(accessToken);

    if (error || !data?.user?.id) {
      return res.status(401).json({
        error: 'INVALID_TOKEN',
        message: 'The access token is invalid or expired.'
      });
    }

    req.authUser = {
      id: data.user.id,
      email: data.user.email ?? null
    };

    // Database requests now carry the verified user's JWT.
    // RLS evaluates auth.uid() as this user, not service_role.
    req.supabase = createUserSupabaseClient(accessToken);

    return next();
  } catch {
    return res.status(503).json({
      error: 'AUTH_UNAVAILABLE',
      message: 'Could not verify the access token.'
    });
  }
}
