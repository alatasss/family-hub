/* Hubungan halaman ↔ kerangka aplikasi (components/Layout.jsx): tombol + di tab bar dan baris aksi di bawah halaman. */
import { createContext, useSyncExternalStore } from 'react'

/** { slot, setNav }: diisi oleh Shell, dibaca oleh PageHeader */
export const ShellCtx = createContext(null)

const mq = typeof window !== 'undefined' ? window.matchMedia('(max-width: 767.98px)') : null
const subscribe = (f) => { mq?.addEventListener('change', f); return () => mq?.removeEventListener('change', f) }
export const usePhone = () => useSyncExternalStore(subscribe, () => !!mq?.matches)
