import { supabase, supabaseEnabled } from '../lib/supabase'
/**
 * Supabase Auth is used when VITE_SUPABASE_URL and a public anon/publishable key are configured.
 * The local adapter remains available only for trying the app without a Supabase project.
 */

const USERS_KEY = 'wp-local-accounts'
const SESSION_KEY = 'wp-local-session'
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* abaikan */ } }

async function digest(text) {
  if (!globalThis.crypto?.subtle) return text
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const fail = (message) => { throw new Error(message) }

const authRedirectUrl = (inviteCode) => {
  const url = new URL(window.location.origin)
  if (inviteCode?.trim()) url.searchParams.set('invite', inviteCode.trim().toUpperCase().slice(0, 6))
  return url.toString()
}

// Akun sementara untuk mencoba di localhost. Hapus sebelum dipakai sungguhan.
export const DEMO_ACCOUNT = { name: 'Tamu', email: 'demo@familyhub.id', password: 'demo1234' }

export const localAuth = {
  async getSession() { return read(SESSION_KEY, null) },
  async signIn({ email, password }) {
    if (email?.trim().toLowerCase() === DEMO_ACCOUNT.email && password === DEMO_ACCOUNT.password) {
      const s = { email: DEMO_ACCOUNT.email, name: DEMO_ACCOUNT.name }
      write(SESSION_KEY, s); return s
    }
    const acc = read(USERS_KEY, {})[email?.trim().toLowerCase()]
    if (!acc || acc.hash !== (await digest(password))) fail('Email atau kata sandi salah.')
    const s = { email: acc.email, name: acc.name }
    write(SESSION_KEY, s); return s
  },
  async signUp({ name, email, password }) {
    email = email?.trim().toLowerCase()
    if (!name?.trim()) fail('Nama wajib diisi.')
    if (!/^\S+@\S+\.\S+$/.test(email ?? '')) fail('Format email belum benar.')
    if ((password ?? '').length < 6) fail('Kata sandi minimal 6 karakter.')
    const all = read(USERS_KEY, {})
    if (all[email]) fail('Email ini sudah terdaftar. Silakan masuk.')
    all[email] = { email, name: name.trim(), hash: await digest(password) }
    write(USERS_KEY, all)
    const s = { email, name: name.trim() }
    write(SESSION_KEY, s); return s
  },
  async signInWithGoogle() { fail('Login Google aktif setelah Supabase dihubungkan.') },
  async signOut() { localStorage.removeItem(SESSION_KEY) },
}

const toSession = (user) => user && ({
  uid: user.id,
  email: user.email,
  name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || '',
})

const supabaseAuth = {
  async getSession() {
    const { data, error } = await supabase.auth.getSession()
    if (error) throw error
    return toSession(data.session?.user)
  },
  onAuthStateChange(callback) {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(toSession(session?.user) ?? null)
    })
    return () => subscription.unsubscribe()
  },
  async signIn({ email, password }) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) {
      if (/email not confirmed/i.test(error.message)) {
        throw new Error('Email belum dikonfirmasi. Buka tautan konfirmasi di email Anda, lalu masuk kembali.')
      }
      if (/invalid login credentials/i.test(error.message)) {
        throw new Error('Email atau kata sandi tidak cocok.')
      }
      throw error
    }
    return toSession(data.user)
  },
  async signUp({ name, email, password, code }) {
    if (!name?.trim()) fail('Nama wajib diisi.')
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { name: name.trim() },
        emailRedirectTo: authRedirectUrl(code),
      },
    })
    if (error) throw error
    if (!data.user) throw new Error('Supabase tidak mengembalikan akun setelah pendaftaran.')
    if (!data.session) return null
    return toSession(data.user)
  },
  async signInWithGoogle({ inviteCode } = {}) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: authRedirectUrl(inviteCode) },
    })
    if (error) {
      if (/unsupported provider|provider is not enabled/i.test(error.message)) {
        throw new Error('Login Google belum diaktifkan di Supabase. Aktifkan Authentication → Providers → Google dan isi OAuth Client ID serta Client Secret.')
      }
      throw error
    }
    return null
  },
  async signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  },
  async resetPassword(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin })
    if (error) throw error
  },
}

export const auth = supabaseEnabled ? supabaseAuth : localAuth
export { supabaseEnabled }
