import { Component } from 'react'

// Mencegah layar kosong: tampilkan pesan dan tombol pemulihan bila terjadi error.
export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { console.error('Terjadi error:', error, info) }
  reset = () => {
    try { Object.keys(localStorage).filter((k) => k.startsWith('aw-pref-')).forEach((k) => localStorage.removeItem(k)) } catch { /* abaikan */ }
    location.reload()
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: '#FFF8F6', fontFamily: '"Helvetica Neue", Helvetica, Inter, Arial, sans-serif', color: '#2B2233' }}>
        <div style={{ maxWidth: 440, background: '#fff', borderRadius: 24, padding: 28, boxShadow: '0 20px 40px -20px rgba(150,90,90,.3)' }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, margin: 0 }}>Ada yang tidak beres</h1>
          <p style={{ fontWeight: 300, marginTop: 8, lineHeight: 1.5 }}>Data kalian aman. Coba muat ulang; jika masih terjadi, kirim pesan error di bawah ini.</p>
          <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, background: '#FFE6E4', color: '#C9505C', padding: 12, borderRadius: 12 }}>{String(this.state.error?.message || this.state.error)}</pre>
          <button onClick={this.reset} style={{ marginTop: 12, background: '#FF8B94', color: '#fff', border: 0, borderRadius: 14, padding: '12px 18px', fontWeight: 500, cursor: 'pointer' }}>Muat ulang</button>
        </div>
      </div>
    )
  }
}
