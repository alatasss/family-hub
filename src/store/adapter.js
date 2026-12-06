/**
 * Lapisan penyimpanan. Versi demo memakai localStorage.
 * Adapter Supabase untuk data keluarga ada di `cloud.js`:
 *   load(): Promise<state|null>
 *   save(state): Promise<void>
 *   subscribe(cb): () => void   // panggil cb(state) saat pasangan mengubah data
 *
 * Contoh Supabase (tabel `planner` berisi kolom id text, data jsonb):
 *   import { createClient } from '@supabase/supabase-js'
 *   const sb = createClient(URL, ANON_KEY)
 *   export const supabaseAdapter = {
 *     async load() { const { data } = await sb.from('planner').select('data').eq('id', 'workspace-id').single(); return data?.data ?? null },
 *     async save(state) { await sb.from('planner').upsert({ id: 'workspace-id', data: state }) },
 *     subscribe(cb) {
 *       const ch = sb.channel('planner').on('postgres_changes', { event: '*', schema: 'public', table: 'planner' }, (p) => cb(p.new.data)).subscribe()
 *       return () => sb.removeChannel(ch)
 *     },
 *   }
 */
const KEY = 'wedding-planner-v3'

export const localAdapter = {
  async load() {
    try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null }
  },
  async save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch (e) { console.warn('Gagal menyimpan', e) }
  },
  subscribe(cb) {
    // Sinkron antar-tab di perangkat yang sama
    const h = (e) => { if (e.key === KEY && e.newValue) cb(JSON.parse(e.newValue)) }
    window.addEventListener('storage', h)
    return () => window.removeEventListener('storage', h)
  },
}

export const prefs = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('aw-pref-' + k)) ?? d } catch { return d } },
  set: (k, v) => { try { localStorage.setItem('aw-pref-' + k, JSON.stringify(v)) } catch { /* abaikan */ } },
}
