import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { makeDesks, nextMonth, type ClassState, type Mode } from '../shared.ts'
import { classRequest } from './api.ts'
import './style.css'

type Data = ClassState & { today: string }
type IconName = 'grid' | 'history' | 'calendar' | 'shuffle' | 'users' | 'clock' | 'check' | 'arrow' | 'layers' | 'info' | 'settings' | 'monitor'
function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
    history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
    shuffle: <><path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 4-3 5-5m3-4c1-2 3-3 5-3h2m-4-4 4 4-4 4"/></>,
    users: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v1"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/></>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/></>,
    settings: <><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="currentColor"/><circle cx="15" cy="17" r="2" fill="currentColor"/></>,
    monitor: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></>
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}
function Brand() {
  return <a className="brand" href="/" aria-label="Denah Kelas, beranda">
    <span className="brand-mark"><svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M7 13 20 6l13 7-13 7-13-7Z" fill="#9bd7ff"/><path d="M7 17v9l13 7v-9L7 17Z" fill="#fff"/><path d="M33 17v9l-13 7v-9l13-7Z" fill="#58adff"/></svg></span>
    <span><strong>Denah Kelas</strong><small>1 TIA · Ruang belajar</small></span>
  </a>
}
function Header({ path }: { path: string }) {
  return <header className="topbar"><div className="top-inner"><Brand/>
    <nav aria-label="Navigasi utama">
      <a className={path === '/' ? 'active' : ''} href="/"><Icon name="grid" size={17}/>Denah</a>
      <a className={path === '/riwayat' ? 'active' : ''} href="/riwayat"><Icon name="history" size={18}/>Riwayat</a>
    </nav>
    <div className="class-tag"><span className="tag-dot"/> Kelas 1 TIA</div>
  </div></header>
}
function formatDate(date: string | null) {
  if (!date) return 'Belum ada'
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(date+'T12:00:00Z'))
}
function Room({ desks, rolling = false }: { desks: string[][]; rolling?: boolean }) {
  return <section className={'room-card '+(rolling ? 'is-rolling' : '')} aria-label="Denah tempat duduk">
    <div className="card-heading"><div className="heading-icon"><Icon name="layers"/></div><div><h2>Peta ruang kelas</h2><p>Denah meja · tampilan ruang</p></div><span className="map-label"><span/> 3D</span></div>
    <div className="room-scroll"><div className="room">
      <div className="front-label"><span/> BAGIAN DEPAN KELAS <span/></div>
      <div className="front-zone">
        <div className="board"><span className="board-line"/><b>Papan tulis</b><span className="board-line short"/></div>
        <div className="tv"><div><Icon name="monitor" size={15}/> Televisi</div></div>
        <div className="door"><span>Pintu kelas</span></div>
      </div>
      <div className="teacher"><span>Meja dosen</span></div>
      <div className="desk-grid">
        {desks.map((names,i) => <div className="desk" key={i} style={{ '--i': i } as React.CSSProperties}>
          <div className="desk-legs" aria-hidden="true"><i/><i/></div>
          <div className="desk-top"><span className="desk-number">MEJA {String(i+1).padStart(2,'0')}</span>
            <div className="names">{names.map(n => <span key={n} data-student={n}>{n}</span>)}</div>
          </div>
        </div>)}
      </div>
      <div className="back-line"><span/> BELAKANG KELAS <span/></div>
    </div></div>
    <div className="room-footer"><span><i className="legend-desk"/> Meja siswa</span><span><i className="legend-front"/> Area pengajar</span><span className="room-count">{desks.length} meja · {desks.flat().length} siswa</span></div>
  </section>
}
// Animate separate nameplates above the room so they can travel between desks.
function seatPositions(root: ParentNode) {
  const positions = new Map<string, DOMRect>()
  root.querySelectorAll<HTMLElement>('[data-student]').forEach(el => {
    positions.set(el.dataset.student || '', el.getBoundingClientRect())
  })
  return positions
}
async function animateSeats(positions: Map<string, DOMRect>, container: HTMLElement = document.body) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const room = container === document.body ? document.querySelector<HTMLElement>('.dashboard .room-card') : container
  if (!room) return
  const targets = [...room.querySelectorAll<HTMLElement>('[data-student]')]
  const layer = document.createElement('div')
  layer.className = 'flight-layer'
  layer.setAttribute('aria-hidden', 'true')
  container.appendChild(layer)
  const animations: Animation[] = []
  try {
    for (const [i, target] of targets.entries()) {
      const from = positions.get(target.dataset.student || '')
      if (!from) continue
      const to = target.getBoundingClientRect()
      const chip = document.createElement('span')
      chip.className = 'flight-chip'
      chip.textContent = target.textContent
      chip.style.left = from.left + 'px'
      chip.style.top = from.top + 'px'
      chip.style.width = from.width + 'px'
      chip.style.height = from.height + 'px'
      layer.appendChild(chip)
      const dx = to.left - from.left, dy = to.top - from.top
      const lift = Math.min(76, 25 + Math.hypot(dx, dy) * .12)
      const turn = dx < 0 ? -4 : 4
      animations.push(chip.animate([
        { transform: 'translate(0,0) scale(1)', offset: 0, boxShadow: '0 2px 3px #183f7020' },
        { transform: `translate(${dx * .22}px, ${dy * .22 - lift * .72}px) scale(1.08) rotate(${turn}deg)`, offset: .28, boxShadow: '0 15px 22px #183f7040' },
        { transform: `translate(${dx * .72}px, ${dy * .72 - lift}px) scale(1.06) rotate(${-turn}deg)`, offset: .68, boxShadow: '0 12px 18px #183f7030' },
        { transform: `translate(${dx}px, ${dy}px) scale(1)`, offset: 1, boxShadow: '0 2px 3px #183f7020' }
      ], { duration: 1500, delay: (i % 6) * 45, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }))
    }
    room.classList.add('seats-in-flight')
    await Promise.all(animations.map(a => a.finished.catch(() => undefined)))
  } finally {
    room.classList.remove('seats-in-flight')
    layer.remove()
  }
}
function Preview({ desks, mode, proximityEnabled, onClose }: { desks: string[][]; mode: Mode; proximityEnabled: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const previous = useRef<Map<string, DOMRect> | null>(null)
  const [sample,setSample] = useState(desks)
  const [playing,setPlaying] = useState(false)
  useEffect(() => {
    const el = dialog.current
    el?.showModal()
    return () => { el?.close() }
  }, [])
  useLayoutEffect(() => {
    if (!previous.current || !dialog.current) return
    const positions = previous.current
    previous.current = null
    void animateSeats(positions, dialog.current).finally(() => setPlaying(false))
  }, [sample])
  function play() {
    if (!dialog.current || playing) return
    previous.current = seatPositions(dialog.current)
    setPlaying(true)
    setSample(makeDesks(mode, sample, proximityEnabled))
  }
  return <dialog className="preview-dialog" ref={dialog} onClose={onClose} aria-labelledby="preview-title">
    <div className="preview-header"><div><h2 id="preview-title">Pratinjau rolling</h2><p>Simulasi animasi. Susunan kelas tidak berubah.</p></div>
      <button className="close-preview" onClick={() => dialog.current?.close()} aria-label="Tutup pratinjau">×</button></div>
    <button className="primary" onClick={play} disabled={playing}><Icon name="shuffle"/>{playing ? 'Memutar…' : 'Putar animasi'}</button>
    <Room desks={sample}/>
  </dialog>
}
function AdminWelcome({ onContinue }: { onContinue: () => void }) {
  return <main className="admin-welcome" lang="en">
    <section className="welcome-panel">
      <div className="welcome-icon"><Icon name="settings" size={26}/></div>
      <p className="welcome-kicker">DENAH KELAS · 1 TIA</p>
      <h1>Admin portal</h1>
      <p>Continue to the classroom rolling settings.</p>
      <div className="welcome-actions">
        <button className="primary" onClick={onContinue}>Continue to settings <Icon name="arrow" size={18}/></button>
        <a className="home-button" href="/">Back to classroom</a>
      </div>
    </section>
  </main>
}
function App() {
  const path = window.location.pathname.replace(/\/$/, '') || '/'
  const [data,setData] = useState<Data | null>(null)
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const [selected,setSelected] = useState<number | null>(null)
  const mutation = useRef(false)
  const generation = useRef(0)
  const loading = useRef(false)
  const [connected,setConnected] = useState(true)
  const [previewOpen,setPreviewOpen] = useState(false)
  const [adminEntered,setAdminEntered] = useState(false)
  const oldPositions = useRef<Map<string, DOMRect> | null>(null)
  const currentData = useRef<Data | null>(null)
  const animationOrigin = useRef<'local' | 'remote'>('local')
  useLayoutEffect(() => { currentData.current = data }, [data])
  useLayoutEffect(() => {
    if (!oldPositions.current || !data) return
    const positions = oldPositions.current
    const origin = animationOrigin.current
    oldPositions.current = null
    void animateSeats(positions).catch(() => undefined).finally(() => {
      endMutation()
      if (origin === 'local') setNotice('Susunan baru berhasil disimpan.')
    })
  }, [data])
  async function load() {
    if (mutation.current || loading.current) return
    loading.current = true
    const requestGeneration = generation.current
    try {
      const r = await classRequest('/api/state')
      if (!r.ok) {
        const body = await r.json().catch(() => ({}))
        throw new Error(body.error || 'Data kelas belum dapat dimuat.')
      }
      const d: Data = await r.json()
      if (mutation.current || requestGeneration !== generation.current) return
      const room = document.querySelector<HTMLElement>('.dashboard .room-card')
      if (room && currentData.current &&
        JSON.stringify(currentData.current.desks) !== JSON.stringify(d.desks) &&
        !document.querySelector('dialog[open]')) {
        oldPositions.current = seatPositions(room)
        animationOrigin.current = 'remote'
        beginMutation()
      }
      setData(previous => JSON.stringify(previous) === JSON.stringify(d) ? previous : d)
      setConnected(true)
      setError('')
    } catch (e) {
      if (mutation.current || requestGeneration !== generation.current) return
      setConnected(false)
      setError(e instanceof Error ? e.message : 'Data kelas belum dapat dimuat.')
    } finally { loading.current = false }
  }
  useEffect(() => {
    void load()
    const timer = window.setInterval(() => { if (!document.hidden) void load() }, 2000)
    const refresh = () => { if (!document.hidden) void load() }
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  function beginMutation() {
    mutation.current = true
    generation.current++
    setBusy(true); setError(''); setNotice('')
  }
  function endMutation() {
    mutation.current = false
    generation.current++
    setBusy(false)
  }
  async function roll() {
    if (mutation.current) return
    beginMutation()
    try {
      const room = document.querySelector<HTMLElement>('.dashboard .room-card')
      const positions = seatPositions(room ?? document.body)
      const r = await classRequest('/api/roll', { method: 'POST' })
      const d = await r.json()
      if (!r.ok) { if (d.desks) setData(d); throw new Error(d.error || 'Rolling gagal.') }
      oldPositions.current = positions
      animationOrigin.current = 'local'
      setData(d)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Rolling gagal. Coba lagi.')
      endMutation()
    }
  }
  async function saveSettings(patch: Partial<Pick<ClassState, 'mode' | 'limitEnabled' | 'proximityEnabled'>>) {
    if (mutation.current) return
    beginMutation()
    try {
      const r = await classRequest('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) })
      const d = await r.json()
      if (!r.ok) throw new Error(d.error || 'Pengaturan gagal disimpan.')
      setData(d); setNotice('Pengaturan berhasil disimpan.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Pengaturan gagal disimpan.') }
    finally { endMutation() }
  }
  const next = data?.lastRoll ? nextMonth(data.lastRoll) : null
  const locked = !!(data?.limitEnabled && next && data.today < next)
  const isAdmin = path === '/admin'
  const isHistory = path === '/riwayat'
  const snapshot = selected !== null ? data?.history[selected] : undefined
  if (isAdmin && !adminEntered) return <AdminWelcome onContinue={() => setAdminEntered(true)}/>
  return <><Header path={path}/><main className="page">
    {!connected && data && <div className="storage-note" role="status"><Icon name="info" size={18}/> Koneksi terputus. Menunggu sinkronisasi ulang.</div>}
    {isAdmin ? <>
      <div className="page-title"><div><div className="eyebrow">PENGATURAN KELAS</div><h1>Admin rolling</h1><p>Atur aturan pengacakan untuk seluruh kelas.</p></div>
        <a className="home-button" href="/"><Icon name="grid" size={18}/> Menuju web utama</a>
      </div>
      {data && <section className="settings-card"><h2>Aturan rolling</h2><p>Perubahan tersimpan otomatis dan berlaku untuk seluruh perangkat.</p>
        <fieldset disabled={busy || !connected}><legend>Mode pasangan</legend>
          <label className="option"><input type="radio" name="mode" checked={data.mode === 'campur'} onChange={() => void saveSettings({ mode: 'campur' })}/><span><b>Campur</b><small>Memasangkan siswa dan siswi sebanyak mungkin.</small></span></label>
          <label className="option"><input type="radio" name="mode" checked={data.mode === 'pisah'} onChange={() => void saveSettings({ mode: 'pisah' })}/><span><b>Pisah</b><small>Memasangkan siswa dengan siswa dan siswi dengan siswi.</small></span></label>
        </fieldset>
        <label className="option"><input type="checkbox" disabled={busy || !connected} checked={data.limitEnabled} onChange={e => void saveSettings({ limitEnabled: e.target.checked })}/><span><b>Batas satu bulan</b><small>Izinkan rolling setelah tanggal yang sama pada bulan berikutnya.</small></span></label>
        <label className="option coded-option"><input type="checkbox" disabled={busy || !connected} checked={data.proximityEnabled} onChange={e => void saveSettings({ proximityEnabled: e.target.checked })}/><span><code>0xB7_A4</code><small>{data.proximityEnabled ? '1' : '0'}</small></span></label>
        <p className="sync-status" role="status">{busy ? 'Menyimpan…' : connected ? 'Sinkron otomatis aktif' : 'Menunggu koneksi'}</p>
      </section>}
    </> : isHistory ? <>
      <div className="page-title"><div><div className="eyebrow">KELAS 1 TIA</div><h1>Riwayat rolling</h1><p>Catatan susunan tempat duduk yang telah dibuat.</p></div></div>
      {data && (snapshot ? <><button className="back-button" onClick={() => setSelected(null)}>← Kembali ke riwayat</button><Room desks={snapshot.desks}/></> :
        <section className="settings-card"><h2>Catatan rolling</h2>{data.history.length ? data.history.map((h,i) => <button className="history-row" key={i} onClick={() => setSelected(i)}><span><b>{formatDate(h.date)}</b><small>Mode {h.mode} · 12 meja</small></span><Icon name="arrow"/></button>) : <div className="empty"><Icon name="history" size={30}/><b>Belum ada riwayat</b><p>Rolling pertama akan tercatat di sini.</p></div>}</section>)}
    </> : <>
      <div className="page-title"><div><div className="eyebrow"><span/> TEKNOLOGI INFORMATIKA MULTIMEDIA DIGITAL</div><h1>Denah tempat duduk</h1><p>Pantau posisi siswa dan kelola rolling kelas 1 TIA setiap bulan.</p></div>
        <div className="date-chip"><Icon name="calendar" size={18}/>{data ? formatDate(data.today) : 'Memuat tanggal'}</div>
      </div>
      {data && <div className="dashboard"><Room desks={data.desks} rolling={busy}/>
        <aside className="side">
          <section className="control-card"><div className="control-title"><div className="heading-icon"><Icon name="shuffle"/></div><h2>Rolling kursi</h2></div>
            <p className="intro">Acak posisi meja untuk susunan kelas berikutnya.</p>
            <div className={'status '+(locked ? 'waiting' : '')}><span className="status-icon"><Icon name={locked ? 'clock' : 'check'} size={19}/></span><div><b>{locked ? 'Menunggu jadwal' : 'Siap rolling'}</b><small>{locked ? 'Tersedia '+formatDate(next) : 'Rolling dapat dilakukan sekarang'}</small></div></div>
            <div className="detail"><span><Icon name="calendar" size={17}/> Rolling terakhir</span><b>{formatDate(data.lastRoll)}</b></div>
            <div className="detail"><span><Icon name="clock" size={17}/> Batas waktu</span><b>{data.limitEnabled ? '1 bulan' : 'Nonaktif'}</b></div>
            <button className="primary" disabled={locked || busy || !connected} onClick={roll}><Icon name="shuffle" size={19}/>{busy ? 'Mengacak kursi…' : 'Rolling sekarang'}</button>
            <p className="button-note">{locked ? 'Tombol aktif kembali pada tanggal yang dijadwalkan.' : 'Posisi setiap siswa akan berpindah meja.'}</p>
            <button className="preview-button" disabled={busy} onClick={() => setPreviewOpen(true)}><Icon name="monitor" size={17}/> Pratinjau animasi</button>
          </section>
          <section className="guide-card"><div className="guide-title"><Icon name="info" size={19}/><h3>Aturan rolling</h3></div><p>Susunan diacak sesuai mode kelas yang ditetapkan admin.</p><div className="guide-stats"><span><Icon name="users" size={17}/> {data.desks.flat().length} siswa</span><span><Icon name="layers" size={17}/> {data.desks.length} meja</span></div></section>
        </aside>
      </div>}
      {previewOpen && data && <Preview desks={data.desks} mode={data.mode} proximityEnabled={data.proximityEnabled} onClose={() => setPreviewOpen(false)}/>}
    </>}
    {error && <div className="message error" role="alert">{error} {!data && <button onClick={load}>Coba lagi</button>}</div>}
    {notice && <div className="message success" role="status"><Icon name="check" size={18}/>{notice}</div>}
  </main><footer className="site-footer"><span>Denah Kelas <b>·</b> 1 TIA</span><span>Teknologi Informatika Multimedia Digital</span></footer></>
}
createRoot(document.getElementById('root')!).render(<App/>)
