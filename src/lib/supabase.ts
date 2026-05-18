import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let client: SupabaseClient | null = null;

if (supabaseUrl && supabaseAnonKey) {
  try {
    client = createClient(supabaseUrl, supabaseAnonKey);
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
  }
}

// Proxy to provide a helpful error message if accessed without initialization
export const supabase = client || new Proxy({} as SupabaseClient, {
  get: (_, prop) => {
    if (prop === 'auth' || prop === 'from' || prop === 'storage' || prop === 'functions' || prop === 'realtime') {
      return new Proxy({} as any, {
        get: () => {
          throw new Error(
            'Supabase connection not initialized. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in the Secrets panel.'
          );
        }
      });
    }
    return undefined;
  }
});
