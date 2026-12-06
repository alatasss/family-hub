import { supabase } from '../lib/supabase'

const firstRow = (result) => Array.isArray(result) ? result[0] ?? null : result

export async function resolveFamily(uid) {
  const { data, error } = await supabase
    .from('family_members')
    .select('family_id, profile')
    .eq('user_id', uid)
    .maybeSingle()
  if (error) throw serverError(error)
  return data ? { familyId: data.family_id, profile: data.profile } : null
}

export const createFamily = () => rpc('create_family')

/** Pesan error server dalam bahasa Indonesia */
const SERVER_ERR = [
  [/invite not found or already used/i, 'Kode undangan tidak valid atau sudah dipakai. Minta undangan baru.'],
  [/invite expired/i, 'Kode undangan sudah kedaluwarsa (berlaku 14 hari). Minta undangan baru.'],
  [/too many invite attempts/i, 'Terlalu banyak percobaan kode undangan. Coba lagi 15 menit lagi.'],
  [/family state is too large/i, 'Data keluarga terlalu besar untuk disimpan. Pindahkan foto/berkas besar ke lampiran.'],
  [/invalid key in family state|too many keys/i, 'Data tidak valid dan ditolak server.'],
  [/already belongs to a family/i, 'Akun ini sudah terhubung ke sebuah keluarga.'],
  [/already joined/i, 'Profil ini sudah bergabung.'],
  [/only the head of family can invite a partner/i, 'Hanya kepala keluarga yang bisa mengundang pasangan.'],
  [/only the head of family can remove the partner/i, 'Hanya kepala keluarga yang bisa mengeluarkan pasangan.'],
  [/only the head of family or partner/i, 'Hanya kepala keluarga atau pasangan yang bisa mengatur anggota.'],
  [/head of family cannot be removed/i, 'Kepala keluarga tidak bisa dikeluarkan.'],
  [/not a member of this family/i, 'Akun ini bukan anggota keluarga tersebut.'],
  [/could not find the function|function .* does not exist|schema cache/i, 'Database Supabase belum diperbarui. Jalankan supabase/schema.sql di SQL Editor.'],
  [/failed to fetch|networkerror|load failed/i, 'Tidak bisa terhubung ke server. Periksa koneksi internet.'],
]
export const serverError = (error) => {
  const msg = error?.message ?? String(error)
  const hit = SERVER_ERR.find(([re]) => re.test(msg))
  return new Error(hit ? hit[1] : msg)
}
const rpc = async (name, args) => {
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw serverError(error)
  return data
}

export async function findInvite(code) {
  const normalized = code.trim().toUpperCase()
  if (normalized.length !== 6) return null
  return firstRow(await rpc('lookup_family_invite', { p_code: normalized }))
}

export async function joinFamily(code) {
  const normalized = code.trim().toUpperCase()
  if (normalized.length !== 6) throw new Error('Kode undangan terdiri dari 6 karakter.')
  const invite = firstRow(await rpc('join_family', { p_code: normalized }))
  if (!invite) throw new Error('Kode undangan tidak valid atau sudah dipakai.')
  return { familyId: invite.family_id, profile: invite.profile, name: invite.name }
}

/** Buat undangan: kode dibuat oleh server (unik, berlaku 14 hari). Undangan lama untuk profil yang sama dibatalkan. */
export async function createInvite(familyId, { profile, name = '', email = '', phone = '' }) {
  const row = firstRow(await rpc('create_family_invite', { p_family_id: familyId, p_profile: profile, p_name: name, p_email: email, p_phone: phone }))
  if (!row?.code) throw new Error('Server tidak mengembalikan kode undangan.')
  return row
}
export const revokeInvite = (familyId, profile) => rpc('revoke_family_invite', { p_family_id: familyId, p_profile: profile })
export const removeMember = (familyId, profile) => rpc('remove_family_member', { p_family_id: familyId, p_profile: profile })

/** Anggota yang sudah bergabung + undangan yang masih berlaku */
export async function loadRoster(familyId) {
  const [m, i] = await Promise.all([
    supabase.from('family_members').select('user_id, profile, email, name, joined_at').eq('family_id', familyId),
    supabase.from('family_invites').select('code, profile, name, email, phone, status, created_at, expires_at')
      .eq('family_id', familyId).eq('status', 'pending').gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false }),
  ])
  if (m.error) throw serverError(m.error)
  const members = m.data ?? []
  // profil pribadi; tabel profiles belum dibuat → tetap jalan tanpa profil
  const profiles = await loadProfiles(members.map((x) => x.user_id)).catch(() => ({}))
  // undangan hanya terbaca oleh kepala keluarga & pasangan; anggota lain mendapat daftar kosong
  return { members, invites: i.error ? [] : i.data ?? [], profiles }
}
export function subscribeRoster(familyId, callback, onError = () => {}) {
  let timer
  let active = true
  const refresh = () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      loadRoster(familyId).then((r) => { if (active) callback(r) }).catch((e) => { if (active) onError(e) })
    }, 150)
  }
  const filter = `family_id=eq.${familyId}`
  const channel = supabase
    .channel(`family-roster-${familyId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'family_members', filter }, refresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'family_invites', filter }, refresh)
    // RLS: hanya profil anggota keluarga sendiri yang terkirim
    .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, refresh)
    .subscribe()
  return () => { active = false; clearTimeout(timer); supabase.removeChannel(channel) }
}

// ── Profil pribadi (tabel profiles) ──
export const PROFILE_FIELDS = [
  'full_name', 'nickname', 'gender', 'birth_place', 'birth_date', 'phone', 'phone_alt', 'city', 'address', 'instagram',
  'occupation', 'company', 'education', 'blood_type', 'rhesus', 'allergies', 'medical_notes',
  'emergency_name', 'emergency_relation', 'emergency_phone', 'bio', 'hobbies', 'favorite_food', 'love_language',
  'clothing_size', 'shoe_size', 'avatar',
]
export async function loadProfiles(userIds) {
  const ids = [...new Set(userIds.filter(Boolean))]
  if (!ids.length) return {}
  const { data, error } = await supabase.from('profiles').select('*').in('user_id', ids)
  if (error) throw serverError(error)
  return Object.fromEntries((data ?? []).map((r) => [r.user_id, r]))
}
const LONG_FIELDS = new Set(['address', 'allergies', 'medical_notes', 'bio', 'hobbies'])
export async function saveProfile(userId, fields) {
  const row = { user_id: userId }
  for (const k of PROFILE_FIELDS) {
    if (!(k in fields)) continue
    if (k === 'birth_date') row[k] = fields[k] || null
    else if (k === 'avatar') row[k] = /^data:image\//.test(fields[k] ?? '') ? fields[k] : ''
    else row[k] = String(fields[k] ?? '').trim().slice(0, LONG_FIELDS.has(k) ? 4000 : 200) // sama dengan batas di server
  }
  const { data, error } = await supabase.from('profiles').upsert(row, { onConflict: 'user_id' }).select().single()
  if (error) throw serverError(error)
  return data
}

/** Realtime adapter for one family's JSON state, stored as rows by collection key. */
/** JSON dengan urutan kunci tetap: jsonb di Postgres mengurutkan ulang kunci, jadi JSON.stringify biasa selalu terlihat "berubah" */
function stableJson(v) {
  if (Array.isArray(v)) return `[${v.map((x) => (x === undefined ? 'null' : stableJson(x))).join(',')}]`
  if (v && typeof v === 'object') return `{${Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stableJson(v[k])}`).join(',')}}`
  return JSON.stringify(v ?? null)
}

export function familyAdapter(familyId) {
  let last = {}
  let saveQueue = Promise.resolve()
  const channelName = `family-state-${familyId}`

  const load = async () => {
    const { data, error } = await supabase
      .from('family_state')
      .select('key, value')
      .eq('family_id', familyId)
    if (error) throw serverError(error)
    const state = Object.fromEntries((data ?? []).map((row) => [row.key, row.value]))
    last = Object.fromEntries(Object.entries(state).map(([key, value]) => [key, stableJson(value)]))
    return Object.keys(state).length ? state : null
  }

  return {
    load,
    save(state) {
      const saveCurrent = async () => {
        const next = Object.fromEntries(Object.entries(state).map(([key, value]) => [key, stableJson(value)]))
        const changed = Object.keys(next).length !== Object.keys(last).length
          || Object.entries(next).some(([key, json]) => last[key] !== json)
        if (changed) {
          const { error } = await supabase.rpc('save_family_state', {
            p_family_id: familyId,
            p_state: state,
          })
          if (error) throw serverError(error)
          last = next
        }
      }
      saveQueue = saveQueue.catch(() => {}).then(saveCurrent)
      return saveQueue
    },
    subscribe(callback, onError = () => {}) {
      let timer
      let active = true
      const refresh = () => {
        clearTimeout(timer)
        timer = setTimeout(async () => {
          try {
            const before = last
            const state = await load()
            // gema dari simpanan sendiri: isinya sama persis dengan yang baru disimpan → tidak perlu memuat ulang tampilan
            const same = Object.keys(before).length === Object.keys(last).length && Object.entries(last).every(([k, json]) => before[k] === json)
            if (active && !same) callback(state)
          } catch (error) {
            if (active) onError(error)
          }
        }, 100)
      }
      const channel = supabase
        .channel(channelName)
        .on('postgres_changes', {
          event: '*',
          schema: 'public',
          table: 'family_state',
          filter: `family_id=eq.${familyId}`,
        }, refresh)
        .subscribe((status, error) => {
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            onError(error ?? new Error(`Realtime Supabase gagal: ${status}`))
          }
        })
      return () => {
        active = false
        clearTimeout(timer)
        supabase.removeChannel(channel)
      }
    },
  }
}
