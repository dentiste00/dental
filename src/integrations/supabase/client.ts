import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// Configuration Supabase
const SUPABASE_URL = 'https://apchbjfccreklhiaaagy.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFwY2hiamZjY3Jla2xoaWFhYWd5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk2NTEwMTgsImV4cCI6MjA3NTIyNzAxOH0.92SoVXHEvKZJLKxO2iKJoGerrzKTAYqGqN2Q86mKxbc';

console.log('Initialisation du client Supabase...');
console.log('URL Supabase:', SUPABASE_URL);

// Création du client Supabase avec des options de débogage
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

// Vérification de la connexion à Supabase
const checkSupabaseConnection = async () => {
  try {
    console.log('Vérification de la connexion à Supabase...');
    const { data, error } = await supabase.from('payments').select('*').limit(1);
    
    if (error) {
      console.error('Erreur de connexion à Supabase:', error);
    } else {
      console.log('Connexion à Supabase réussie!');
      console.log('Nombre de paiements trouvés:', data?.length || 0);
    }
  } catch (err) {
    console.error('Erreur lors de la vérification de la connexion à Supabase:', err);
  }
};

// Exécuter la vérification de connexion
checkSupabaseConnection();