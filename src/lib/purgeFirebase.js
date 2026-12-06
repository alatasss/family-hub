// Sekali jalan: hapus sisa data Firebase lama di browser (cache Firestore, sesi Auth, Analytics).
// Aplikasi sekarang hanya memakai Supabase.
const DONE = 'fh-firebase-purged'

export function purgeFirebase() {
  try { if (localStorage.getItem(DONE)) return } catch { return }
  try {
    for (const store of [localStorage, sessionStorage]) {
      for (const k of Object.keys(store)) if (/^(firebase|firestore|_ga)/i.test(k)) store.removeItem(k)
    }
  } catch { /* abaikan */ }
  const drop = (name) => new Promise((res) => {
    const r = indexedDB.deleteDatabase(name)
    r.onsuccess = r.onerror = r.onblocked = () => res()
  })
  const names = indexedDB?.databases
    ? indexedDB.databases().then((list) => list.map((d) => d.name).filter((n) => /^(firestore|firebase)/i.test(n ?? '')))
    : Promise.resolve(['firebaseLocalStorageDb', 'firebase-heartbeat-database', 'firebase-installations-database'])
  names.then((list) => Promise.all(list.map(drop)))
    .then(() => { try { localStorage.setItem(DONE, '1') } catch { /* abaikan */ } })
    .catch(() => {})
}
