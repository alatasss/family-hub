import { createClient } from '@supabase/supabase-js'

// Semua data aplikasi (akun, keluarga, undangan, catatan, lampiran) disimpan di Supabase.
const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY)?.trim()

export const supabaseEnabled = Boolean(url && key)
export const supabase = supabaseEnabled
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null
