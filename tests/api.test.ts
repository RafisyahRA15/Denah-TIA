import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('API menyimpan rolling dan menolak rolling sebelum waktunya', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'denah-test-'))
  process.env.CLASS_DATA_DIR = dir
  const { app } = await import('../app.ts')
  const server = app.listen(0, '127.0.0.1')
  await new Promise<void>(resolve => server.once('listening', resolve))
  const address = server.address()
  assert.ok(address && typeof address !== 'string')
  const base = `http://127.0.0.1:${address.port}`
  try {
    const initial = await (await fetch(base + '/api/state')).json()
    assert.equal(initial.desks.length, 12)
    const settings = await fetch(base + '/api/settings', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'pisah', limitEnabled: true, proximityEnabled: true })
    })
    assert.equal(settings.status, 200)
    const partial = await fetch(base + '/api/settings', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proximityEnabled: false })
    })
    assert.equal(partial.status, 200)
    assert.equal((await partial.json()).mode, 'pisah')
    await fetch(base + '/api/settings', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ proximityEnabled: true })
    })
    const otherDevice = await (await fetch(base + '/api/state')).json()
    assert.equal(otherDevice.mode, 'pisah')
    assert.equal(otherDevice.proximityEnabled, true)
    const roll = await fetch(base + '/api/roll', { method: 'POST' })
    assert.equal(roll.status, 200)
    const state = await roll.json()
    assert.equal(state.history.length, 1)
    assert.equal(state.proximityEnabled, true)
    assert.equal((await fetch(base + '/api/roll', { method: 'POST' })).status, 409)
    assert.equal((await (await fetch(base + '/api/state')).json()).history.length, 1)
  } finally {
    await new Promise<void>((resolve, reject) => server.close(err => err ? reject(err) : resolve()))
    // SQLite may retain its file handle on Windows until the process exits.
    try {
      rmSync(join(dir, 'class.sqlite'), { force: true })
      rmdirSync(dir)
    } catch { /* temporary file */ }
  }
})
