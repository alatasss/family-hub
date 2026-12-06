// Template kosong. Semua data diisi sendiri oleh keluarga.
import { ALL_COLLECTION_KEYS } from './modules'
import { APP_NAME } from './constants'

export const createSeed = () => ({
  version: 4,
  ...Object.fromEntries(ALL_COLLECTION_KEYS.map((k) => [k, []])),
  members: [],
  settings: {
    name1: '', name2: '',
    weddingDate: '', akadVenue: '', resepsiVenue: '',
  },
  tasks: [],
  budget: {
    total: 0,
    allocations: { venue: 0, katering: 0, busana: 0, dekorasi: 0, dokumentasi: 0, undangan: 0, mahar: 0, hiburan: 0, cincin: 0, lain: 0 },
  },
  transactions: [],
  guests: [],
  vendors: [],
  events: [],
  moodboard: [],
  seserahan: [],
  notes: [],
  // Lamaran: detail acara + anggaran sendiri, biaya, hantaran, persiapan
  engagement: { date: '', time: '', place: '', budget: 0, alloc: {} },
  engagement_costs: [],
  engagement_gifts: [],
  // Hari H: susunan acara; setelah acara: amplop & hadiah dari tamu
  rundown: [],
  gifts_received: [],
  activity: [],
})

// Lengkapi data lama dengan koleksi/pengaturan baru tanpa menghapus isinya
export const migrate = (d) => {
  if (!d) return d
  const base = createSeed()
  const familyName = d.settings?.familyName?.trim()
  const previousDefaultNames = ["Ali's Family", 'Ali’s Family']
  // Status undangan & kode kini dikelola server (Supabase), bukan di data keluarga.
  // Peran juga tetap: kepala keluarga & pasangan.
  // eslint-disable-next-line no-unused-vars
  const { partner, ownerEmail, inviteCode, role1, role2, ...settings } = d.settings ?? {}
  // eslint-disable-next-line no-unused-vars
  const members = (d.members ?? []).map(({ code, status, ...m }) => m)
  return {
    ...base,
    ...d,
    members,
    settings: {
      ...base.settings,
      ...settings,
      name2: settings.name2 || partner?.name || '',
      ...(previousDefaultNames.includes(familyName) ? { familyName: APP_NAME } : {}),
    },
    budget: d.budget ?? base.budget,
    // Persiapan lamaran kini satu daftar dengan Checklist (periode "Persiapan Lamaran")
    tasks: [...(d.tasks ?? []), ...(d.engagement_tasks ?? []).filter((t) => !(d.tasks ?? []).some((x) => x.id === t.id)).map((t) => ({ period: 'lamaran', category: 'lain', assignee: t.who || 'berdua', due: t.due || d.engagement?.date || '', priority: 'sedang', status: t.done ? 'done' : 'todo', notes: '', needsApproval: false, approvals: { p1: false, p2: false }, id: t.id, title: t.title, createdBy: t.createdBy, createdAt: t.createdAt }))],
    engagement_tasks: [],
  }
}
