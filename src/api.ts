import { initialState, jakartaToday, makeDesks, nextMonth, type ClassState } from '../shared.ts'

const key = 'denah-tia-local-v1'
let localOnly = false
function localRequest(path: string, options?: RequestInit): Response {
  let state: ClassState
  try { state = JSON.parse(localStorage.getItem(key) || 'null') || initialState() }
  catch { state = initialState() }
  const today = jakartaToday()
  const reply = (status = 200, extra = {}) => new Response(JSON.stringify({ ...state, today, localOnly: true, ...extra }), {
    status, headers: { 'Content-Type': 'application/json' }
  })
  if (path === '/api/roll') {
    if (state.limitEnabled && state.lastRoll && today < nextMonth(state.lastRoll)) return reply(409, { error: 'Rolling belum tersedia.' })
    state.desks = makeDesks(state.mode, state.desks, state.proximityEnabled)
    state.lastRoll = today
    state.history.unshift({ date: today, mode: state.mode, desks: state.desks })
  } else if (path === '/api/settings') {
    const settings = JSON.parse(String(options?.body || '{}'))
    state = { ...state, mode: settings.mode, limitEnabled: settings.limitEnabled, proximityEnabled: settings.proximityEnabled }
  }
  if (path !== '/api/state') localStorage.setItem(key, JSON.stringify(state))
  return reply()
}
export async function classRequest(path: string, options?: RequestInit): Promise<Response> {
  if (localOnly) return localRequest(path, options)
  const response = await fetch(path, options)
  if (path === '/api/state' && response.status === 503) {
    const body = await response.clone().json().catch(() => null)
    if (body?.code === 'STORAGE_NOT_CONFIGURED') {
      localOnly = true
      return localRequest(path, options)
    }
  }
  return response
}
