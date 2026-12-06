import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
const key = anonKey || publishableKey

if (!!url !== !!key) {
  throw new Error('Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env.local untuk mengaktifkan Supabase.')
}

export const supabaseEnabled = Boolean(url && key)
export const supabase = supabaseEnabled ? createClient(url, key) : null
