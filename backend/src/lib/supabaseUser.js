import { createClient } from '@supabase/supabase-js';
import { config } from '../config/env.js';

export function createUserSupabaseClient(accessToken) {
  if (!config.supabaseUrl || !config.supabasePublishableKey) {
    throw new Error('Supabase is not configured.');
  }

  return createClient(config.supabaseUrl, config.supabasePublishableKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false
    }
  });
}
