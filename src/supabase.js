import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
const placeholder = /PEGA_AQUI|TU_CLAVE|TU_SUPABASE|TU-PROYECTO|YOUR_|PLACEHOLDER/i;

export const supabaseConfigured = Boolean(url && key && !placeholder.test(url) && !placeholder.test(key));
export const supabase = supabaseConfigured
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;
