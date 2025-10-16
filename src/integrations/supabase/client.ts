import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// Configuration Supabase (auth only; logs désactivés)
const SUPABASE_URL = 'https://apchbjfccreklhiaaagy.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFwY2hiamZjY3Jla2xoaWFhYWd5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk2NTEwMTgsImV4cCI6MjA3NTIyNzAxOH0.92SoVXHEvKZJLKxO2iKJoGerrzKTAYqGqN2Q86mKxbc';

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  },
  global: {
    headers: {
      'X-Client-Info': 'grin-aid/1.0.0'
    }
  }
});