/** Preferensi tampilan per perangkat (tema, bahasa, profil aktif). Data keluarga disimpan di Supabase. */
export const prefs = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('aw-pref-' + k)) ?? d } catch { return d } },
  set: (k, v) => { try { localStorage.setItem('aw-pref-' + k, JSON.stringify(v)) } catch { /* abaikan */ } },
}
