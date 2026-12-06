// Template kosong. Semua data diisi sendiri oleh keluarga.
import { ALL_COLLECTION_KEYS } from './modules'
import { APP_NAME } from './constants'

const code = () => Math.random().toString(36).slice(2, 8).toUpperCase()

export const createSeed = () => ({
  version: 4,
  ...Object.fromEntries(ALL_COLLECTION_KEYS.map((k) => [k, []])),
  members: [],
  settings: {
    name1: '', name2: '', role1: 'Calon Pengantin Pria', role2: 'Calon Pengantin Wanita',
    weddingDate: '', akadVenue: '', resepsiVenue: '', inviteCode: code(),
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
  activity: [],
})

// Lengkapi data lama dengan koleksi/pengaturan baru tanpa menghapus isinya
export const migrate = (d) => {
  if (!d) return d
  const base = createSeed()
  const familyName = d.settings?.familyName?.trim()
  const previousDefaultNames = ["Ali's Family", 'Ali’s Family']
  return {
    ...base,
    ...d,
    settings: {
      ...base.settings,
      ...d.settings,
      ...(previousDefaultNames.includes(familyName) ? { familyName: APP_NAME } : {}),
    },
    budget: d.budget ?? base.budget,
  }
}
