import { createClient } from '@supabase/supabase-js';
import { config } from '../config/env.js';

export const supabaseAdmin =
  config.supabaseUrl && config.supabaseSecretKey
    ? createClient(config.supabaseUrl, config.supabaseSecretKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false
        }
      })
    : null;
