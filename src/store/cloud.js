import { supabase } from '../lib/supabase'

const firstRow = (result) => Array.isArray(result) ? result[0] ?? null : result

export async function resolveFamily(uid) {
  const { data, error } = await supabase
    .from('family_members')
    .select('family_id, profile')
    .eq('user_id', uid)
    .maybeSingle()
  if (error) throw error
  return data ? { familyId: data.family_id, profile: data.profile } : null
}

export async function createFamily() {
  const { data, error } = await supabase.rpc('create_family')
  if (error) throw error
  return data
}

export async function findInvite(code) {
  const normalized = code.trim().toUpperCase()
  if (normalized.length < 4) return null
  const { data, error } = await supabase.rpc('lookup_family_invite', { p_code: normalized })
  if (error) throw error
  return firstRow(data)
}

export async function joinFamily(code) {
  const { data, error } = await supabase.rpc('join_family', { p_code: code.trim().toUpperCase() })
  if (error) {
    if (/invite not found or already used/i.test(error.message)) {
      throw new Error('Kode undangan tidak valid atau sudah dipakai. Minta pemilik keluarga mengirim undangan baru.')
    }
    if (/this account already belongs to a family/i.test(error.message)) {
      throw new Error('Akun ini sudah terhubung ke keluarga.')
    }
    throw error
  }
  const invite = firstRow(data)
  if (!invite) throw new Error('Kode undangan tidak ditemukan atau sudah dipakai.')
  return { familyId: invite.family_id, profile: invite.profile }
}

function inviteList(state) {
  const invites = []
  const partner = state.settings?.partner
  if (partner?.code && partner.status !== 'joined') {
    invites.push({ code: partner.code, profile: 'p2', name: partner.name ?? '' })
  }
  for (const member of state.members ?? []) {
    if (member.code && member.status !== 'joined') {
      invites.push({ code: member.code, profile: member.id, name: member.name ?? '' })
    }
  }
  return invites
}

/** Realtime adapter for one family's JSON state, stored as rows by collection key. */
export function familyAdapter(familyId) {
  let last = {}
  let saveQueue = Promise.resolve()
  const channelName = `family-state-${familyId}`

  const load = async () => {
    const { data, error } = await supabase
      .from('family_state')
      .select('key, value')
      .eq('family_id', familyId)
    if (error) throw error
    const state = Object.fromEntries((data ?? []).map((row) => [row.key, row.value]))
    last = Object.fromEntries(Object.entries(state).map(([key, value]) => [key, JSON.stringify(value)]))
    return Object.keys(state).length ? state : null
  }

  return {
    load,
    save(state) {
      const saveCurrent = async () => {
        const next = Object.fromEntries(Object.entries(state).map(([key, value]) => [key, JSON.stringify(value ?? null)]))
        const changed = Object.keys(next).length !== Object.keys(last).length
          || Object.entries(next).some(([key, json]) => last[key] !== json)
        if (changed) {
          const { error } = await supabase.rpc('save_family_state', {
            p_family_id: familyId,
            p_state: state,
          })
          if (error) throw error
          last = next
        }
        if ('settings' in state || 'members' in state) {
          const { error } = await supabase.rpc('sync_family_invites', {
            p_family_id: familyId,
            p_invites: inviteList(state),
          })
          if (error) throw error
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
            const state = await load()
            if (active) callback(state)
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
