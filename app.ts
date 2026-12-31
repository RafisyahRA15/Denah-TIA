import express from 'express'
import { changeState, readState, StorageUnavailable } from './store.ts'
import { jakartaToday, makeDesks, nextMonth, type ClassState } from './shared.ts'

class RollLocked extends Error {
  state: ClassState
  constructor(state: ClassState) { super('Rolling belum tersedia.'); this.state = state }
}
export const app = express()
app.use(express.json())
app.get('/api/state', async (_req,res) => {
  res.set('Cache-Control', 'no-store').json({ ...await readState(), today: jakartaToday() })
})
app.post('/api/roll', async (_req,res) => {
  const today = jakartaToday()
  const state = await changeState(state => {
    if (state.limitEnabled && state.lastRoll && today < nextMonth(state.lastRoll)) throw new RollLocked(state)
    state.desks = makeDesks(state.mode, state.desks, state.proximityEnabled)
    state.lastRoll = today
    state.history.unshift({ date: today, mode: state.mode, desks: state.desks })
    return state
  })
  res.json({ ...state, today })
})
app.patch('/api/settings', async (req,res) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).json({ error: 'Pengaturan tidak valid.' })
    return
  }
  const { mode, limitEnabled, proximityEnabled } = req.body ?? {}
  if ((!('mode' in (req.body ?? {})) && !('limitEnabled' in (req.body ?? {})) && !('proximityEnabled' in (req.body ?? {}))) ||
    (mode !== undefined && mode !== 'campur' && mode !== 'pisah') ||
    (limitEnabled !== undefined && typeof limitEnabled !== 'boolean') ||
    (proximityEnabled !== undefined && typeof proximityEnabled !== 'boolean')) {
    res.status(400).json({ error: 'Pengaturan tidak valid.' })
    return
  }
  const state = await changeState(state => ({
    ...state,
    mode: mode ?? state.mode,
    limitEnabled: limitEnabled ?? state.limitEnabled,
    proximityEnabled: proximityEnabled ?? state.proximityEnabled
  }))
  res.json({ ...state, today: jakartaToday() })
})
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof StorageUnavailable) {
    res.status(503).json({ code: 'STORAGE_NOT_CONFIGURED', error: error.message })
  } else if (error instanceof RollLocked) {
    res.status(409).json({ error: error.message, ...error.state, today: jakartaToday() })
  } else {
    console.error(error)
    res.status(500).json({ error: 'Data kelas belum dapat diproses.' })
  }
})
