import { supabase, supabaseEnabled } from '../lib/supabase'
/** Autentikasi: hanya Supabase Auth (email + kata sandi, dan Google). */

const fail = (message) => { throw new Error(message) }

const authRedirectUrl = (inviteCode) => {
  const url = new URL(window.location.pathname, window.location.origin)
  if (inviteCode?.trim()) url.searchParams.set('invite', inviteCode.trim().toUpperCase().slice(0, 6))
  return url.toString()
}

/** Pesan error Supabase Auth dalam bahasa Indonesia */
const AUTH_ERR = [
  [/invalid login credentials/i, 'Email atau kata sandi tidak cocok.'],
  [/email not confirmed/i, 'Email belum dikonfirmasi. Buka tautan konfirmasi di email Anda, lalu masuk kembali.'],
  [/user already registered|already been registered/i, 'Email ini sudah terdaftar. Silakan masuk.'],
  [/password should be at least|weak password|weak_password/i, 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.'],
  [/new password should be different/i, 'Kata sandi baru harus berbeda dari yang lama.'],
  [/unable to validate email|invalid format|email address .* is invalid/i, 'Format email belum benar.'],
  [/rate limit|too many requests|for security purposes/i, 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'],
  [/signups? not allowed|signup is disabled/i, 'Pendaftaran akun baru sedang dinonaktifkan di Supabase.'],
  [/unsupported provider|provider is not enabled/i, 'Login Google belum diaktifkan di Supabase (Authentication → Providers → Google).'],
  [/auth session missing/i, 'Sesi sudah berakhir. Silakan masuk kembali.'],
  [/failed to fetch|networkerror|load failed/i, 'Tidak bisa terhubung ke server. Periksa koneksi internet.'],
]
const authError = (error) => {
  const msg = error?.message ?? String(error)
  const hit = AUTH_ERR.find(([re]) => re.test(msg))
  return new Error(hit ? hit[1] : msg)
}

/** Error dari tautan email / Google yang dikembalikan lewat URL (?error_description=… atau #error_description=…) */
export function takeAuthUrlError() {
  const q = new URLSearchParams(window.location.search)
  const h = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const desc = q.get('error_description') || h.get('error_description')
  if (!desc) return ''
  const url = new URL(window.location.href)
  for (const k of ['error', 'error_code', 'error_description']) url.searchParams.delete(k)
  url.hash = ''
  window.history.replaceState(null, '', url.toString())
  if (/expired|invalid/i.test(desc)) return 'Tautan sudah kedaluwarsa atau tidak valid. Silakan minta tautan baru.'
  return authError(new Error(desc.replace(/\+/g, ' '))).message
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
    // jangan memanggil fungsi Supabase lain di dalam callback ini (bisa macet), cukup teruskan
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      callback(toSession(session?.user) ?? null, event)
    })
    return () => subscription.unsubscribe()
  },
  async signIn({ email, password }) {
    if (!/^\S+@\S+\.\S+$/.test(email?.trim() ?? '')) fail('Format email belum benar.')
    if (!password) fail('Kata sandi wajib diisi.')
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw authError(error)
    return toSession(data.user)
  },
  async signUp({ name, email, password, code }) {
    if (!name?.trim()) fail('Nama wajib diisi.')
    if (!/^\S+@\S+\.\S+$/.test(email?.trim() ?? '')) fail('Format email belum benar.')
    if ((password ?? '').length < 6) fail('Kata sandi minimal 6 karakter.')
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { name: name.trim() },
        emailRedirectTo: authRedirectUrl(code),
      },
    })
    if (error) throw authError(error)
    if (!data.user) throw new Error('Supabase tidak mengembalikan akun setelah pendaftaran.')
    // Email sudah terdaftar: Supabase tidak memberi error, tapi identities kosong
    if (!data.session && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      fail('Email ini sudah terdaftar. Silakan masuk, atau pakai "Lupa kata sandi".')
    }
    if (!data.session) return null
    return toSession(data.user)
  },
  async signInWithGoogle({ inviteCode } = {}) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: authRedirectUrl(inviteCode) },
    })
    if (error) throw authError(error)
    return null
  },
  async signOut() {
    const { error } = await supabase.auth.signOut()
    // offline / sesi sudah kedaluwarsa: tetap keluar di perangkat ini
    if (error) await supabase.auth.signOut({ scope: 'local' })
  },
  async resetPassword(email) {
    if (!/^\S+@\S+\.\S+$/.test(email?.trim() ?? '')) fail('Isi email akun Anda dulu.')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: authRedirectUrl() })
    if (error) throw authError(error)
  },
  async updatePassword(password) {
    if ((password ?? '').length < 6) fail('Kata sandi minimal 6 karakter.')
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw authError(error)
  },
}

export const auth = supabaseAuth
export { supabaseEnabled }
