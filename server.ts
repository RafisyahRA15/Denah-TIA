import express from 'express'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { createServer } from 'node:http'
import { initialState, jakartaToday, makeDesks, nextMonth, type ClassState } from './shared.ts'

const dataDir = resolve(process.env.CLASS_DATA_DIR || 'data')
mkdirSync(dataDir, { recursive: true })
const db = new DatabaseSync(resolve(dataDir, 'class.sqlite'))
db.exec('CREATE TABLE IF NOT EXISTS class_state (id INTEGER PRIMARY KEY, value TEXT NOT NULL)')
db.prepare('INSERT OR IGNORE INTO class_state (id, value) VALUES (1, ?)').run(JSON.stringify(initialState()))
const read = (): ClassState => ({
  proximityEnabled: false,
  ...JSON.parse((db.prepare('SELECT value FROM class_state WHERE id = 1').get() as { value: string }).value)
})
const save = (state: ClassState) => db.prepare('UPDATE class_state SET value = ? WHERE id = 1').run(JSON.stringify(state))
const app = express()
app.use(express.json())
app.get('/api/state', (_req,res) => res.json({ ...read(), today: jakartaToday() }))
app.post('/api/roll', (_req,res) => {
  const state = read(), today = jakartaToday()
  if (state.limitEnabled && state.lastRoll && today < nextMonth(state.lastRoll)) {
    res.status(409).json({ error: 'Rolling belum tersedia.', ...state, today })
    return
  }
  try {
    state.desks = makeDesks(state.mode, state.desks, state.proximityEnabled)
    state.lastRoll = today
    state.history.unshift({ date: today, mode: state.mode, desks: state.desks })
    save(state)
    res.json({ ...state, today })
  } catch {
    res.status(500).json({ error: 'Susunan belum berhasil dibuat. Coba lagi.' })
  }
})
app.patch('/api/settings', (req,res) => {
  const { mode, limitEnabled, proximityEnabled } = req.body ?? {}
  if ((mode !== 'campur' && mode !== 'pisah') || typeof limitEnabled !== 'boolean' || typeof proximityEnabled !== 'boolean') {
    res.status(400).json({ error: 'Pengaturan tidak valid.' })
    return
  }
  const state = read()
  state.mode = mode
  state.limitEnabled = limitEnabled
  state.proximityEnabled = proximityEnabled
  save(state)
  res.json({ ...state, today: jakartaToday() })
})
const production = process.argv.includes('--production') || process.env.NODE_ENV === 'production'
if (production) {
  app.use(express.static(resolve('dist')))
  app.use((_req,res) => res.sendFile(resolve('dist/index.html')))
} else {
  const { createServer: createViteServer } = await import('vite')
  const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' })
  app.use(vite.middlewares)
}
const port = Number(process.env.PORT || 3000)
createServer(app).listen(port, '0.0.0.0', () => console.log(`Denah 1 TIA berjalan di http://localhost:${port}`))
