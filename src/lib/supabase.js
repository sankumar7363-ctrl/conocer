import { createClient } from '@supabase/supabase-js'

// Supabase Project URL and publishable (anon) key are public client-side config,
// safe for browser bundles and protected by Postgres Row Level Security (RLS).
const DEFAULT_SUPABASE_URL = 'https://wamzzrqvdppxzctbhknm.supabase.co'
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_AjoOYs9xjNFc43TUSTSkNg_aw6NE4cz'

const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || DEFAULT_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-public-anon-key'),
)

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
