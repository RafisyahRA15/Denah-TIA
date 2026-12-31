import { initialState, resetLegacyHistory, upgradeRoster, type ClassState } from './shared.ts'

function normalize(state: ClassState): ClassState {
  return resetLegacyHistory(upgradeRoster({ ...state, proximityEnabled: state.proximityEnabled ?? false }))
}
export class StorageUnavailable extends Error {}
type Change = (state: ClassState) => ClassState
let local: Promise<{ read: () => ClassState; change: (fn: Change) => ClassState }> | undefined
let pool: import('pg').Pool | undefined
let initialized: Promise<void> | undefined
async function postgres() {
  if (!pool) {
    const { Pool } = await import('pg')
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 })
  }
  return pool
}
async function readyPostgres() {
  const db = await postgres()
  if (!initialized) initialized = (async () => {
    await db.query('CREATE TABLE IF NOT EXISTS class_state (id INTEGER PRIMARY KEY, value TEXT NOT NULL)')
    await db.query('INSERT INTO class_state (id, value) VALUES (1, $1) ON CONFLICT (id) DO NOTHING', [JSON.stringify(initialState())])
  })().catch(error => { initialized = undefined; throw error })
  await initialized
  return db
}
async function sqlite() {
  if (!local) local = (async () => {
    const { DatabaseSync } = await import('node:sqlite')
    const { mkdirSync } = await import('node:fs')
    const { resolve } = await import('node:path')
    const dir = resolve(process.env.CLASS_DATA_DIR || 'data')
    mkdirSync(dir, { recursive: true })
    const db = new DatabaseSync(resolve(dir, 'class.sqlite'))
    db.exec('CREATE TABLE IF NOT EXISTS class_state (id INTEGER PRIMARY KEY, value TEXT NOT NULL)')
    db.prepare('INSERT OR IGNORE INTO class_state (id, value) VALUES (1, ?)').run(JSON.stringify(initialState()))
    const read = () => {
      const raw: ClassState = JSON.parse((db.prepare('SELECT value FROM class_state WHERE id = 1').get() as { value: string }).value)
      const state = normalize(raw)
      if (!raw.desks.some(desk => desk.includes('Husna')) || (raw.historyResetVersion ?? 0) < 1) {
        db.prepare('UPDATE class_state SET value = ? WHERE id = 1').run(JSON.stringify(state))
      }
      return state
    }
    return { read, change: (fn: Change) => {
      const state = fn(read())
      db.prepare('UPDATE class_state SET value = ? WHERE id = 1').run(JSON.stringify(state))
      return state
    } }
  })()
  return local
}
function remote() {
  if (process.env.DATABASE_URL) return true
  if (process.env.VERCEL) throw new StorageUnavailable('Database bersama belum dikonfigurasi.')
  return false
}
export async function readState(): Promise<ClassState> {
  if (!remote()) return (await sqlite()).read()
  const result = await (await readyPostgres()).query('SELECT value FROM class_state WHERE id = 1')
  const raw: ClassState = JSON.parse(result.rows[0].value)
  if (!raw.desks.some(desk => desk.includes('Husna')) || (raw.historyResetVersion ?? 0) < 1) return changeState(state => state)
  return normalize(raw)
}
export async function changeState(fn: Change): Promise<ClassState> {
  if (!remote()) return (await sqlite()).change(fn)
  const client = await (await readyPostgres()).connect()
  try {
    await client.query('BEGIN')
    const result = await client.query('SELECT value FROM class_state WHERE id = 1 FOR UPDATE')
    const state = fn(normalize(JSON.parse(result.rows[0].value)))
    await client.query('UPDATE class_state SET value = $1 WHERE id = 1', [JSON.stringify(state)])
    await client.query('COMMIT')
    return state
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally { client.release() }
}
