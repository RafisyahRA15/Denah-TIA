import test from 'node:test'
import assert from 'node:assert/strict'
import { boys, girls, initialDesks, initialState, makeDesks, nearbyDesks, nextMonth, resetLegacyHistory, upgradeRoster, validPairing } from '../shared.ts'

test('riwayat lama dihapus sekali tanpa mengubah denah dan jadwal', () => {
  const old = initialState()
  delete old.historyResetVersion
  old.lastRoll = '2026-01-04'
  old.history = [{ date: old.lastRoll, mode: old.mode, desks: old.desks }]
  const cleared = resetLegacyHistory(old)
  assert.deepEqual(cleared.history, [])
  assert.deepEqual(cleared.desks, old.desks)
  assert.equal(cleared.lastRoll, old.lastRoll)
  const withNewRoll = { ...cleared, history: old.history }
  assert.deepEqual(resetLegacyHistory(withNewRoll).history, old.history)
})

test('Husna melengkapi kursi kosong tanpa mengubah riwayat atau tanggal', () => {
  const state = initialState()
  const index = state.desks.findIndex(d => d.includes('Husna'))
  state.desks[index] = state.desks[index].filter(n => n !== 'Husna')
  state.lastRoll = '2026-01-04'
  const upgraded = upgradeRoster(state)
  assert.deepEqual(upgraded.desks[index], ['Juni', 'Husna'])
  assert.equal(upgraded.lastRoll, state.lastRoll)
  assert.deepEqual(upgraded.history, state.history)
  assert.deepEqual(upgradeRoster(upgraded), upgraded)
})

test('tanggal bulanan mengikuti akhir bulan', () => {
  assert.equal(nextMonth('2026-01-04'), '2026-02-04')
  assert.equal(nextMonth('2026-01-31'), '2026-02-28')
  assert.equal(nextMonth('2028-01-31'), '2028-02-29')
  assert.equal(nextMonth('2026-12-04'), '2027-01-04')
})
for (const mode of ['campur','pisah'] as const) {
  test(`Azka dan Hidayat selalu berbeda meja: ${mode}`, () => {
    for (const proximity of [false, true]) {
      let previous = initialDesks
      for (let round = 0; round < 200; round++) {
        const desks = makeDesks(mode, previous, proximity)
        assert.ok(validPairing(desks))
        assert.deepEqual(desks.flat().sort(), [...boys,...girls].sort())
        previous = desks
      }
    }
  })
  test(`jarak meja ${mode}`, () => {
    let previous = initialDesks
    for (let round=0;round<100;round++) {
      const desks = makeDesks(mode, previous, true)
      assert.ok(nearbyDesks(desks))
      assert.notEqual(desks.findIndex(d => d.includes('Balqis')), desks.findIndex(d => d.includes('Azka')))
      assert.deepEqual(desks.flat().sort(), [...boys,...girls].sort())
      for (let i=0;i<desks.length;i++) for (const name of desks[i]) assert.ok(!previous[i].includes(name))
      previous = desks
    }
  })
  test(`rolling ${mode} memindahkan semua siswa`, () => {
    let previous = initialDesks
    for (let round=0;round<30;round++) {
      const desks = makeDesks(mode, previous)
      assert.equal(desks.length, 12)
      assert.ok(desks.every(desk => desk.length === 2))
      assert.deepEqual([...desks.flat()].sort(), [...boys,...girls].sort())
      for (let i=0;i<desks.length;i++) {
        for (const name of desks[i]) assert.ok(!previous[i].includes(name))
        if (desks[i].length === 2) {
          const same = boys.includes(desks[i][0]) === boys.includes(desks[i][1])
          assert.equal(same, mode === 'pisah')
        }
      }
      previous = desks
    }
  })
}
