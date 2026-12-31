export type Mode = 'campur' | 'pisah'
export const boys = ['Azmy','Rafan','Rachael','Dzaky','Rafi','Faza','Derri','Azka','Dandi','Syukur','Ali','Hidayat']
export const girls = ['Hana','Aisyah','Oriska','Nisa','Dapira','Balqis','Aulin','Zahra','Juni','Saskia','Bila','Husna']
export const initialDesks: string[][] = [
  ['Hana','Aisyah'],['Azmy','Rafan'],['Aulin','Zahra'],['Dandi','Syukur'],
  ['Rachael','Dzaky'],['Dapira','Balqis'],['Derri','Azka'],['Saskia','Bila'],
  ['Oriska','Nisa'],['Rafi','Faza'],['Juni','Husna'],['Ali','Hidayat']
]
export type Roll = { date: string; mode: Mode; desks: string[][] }
export type ClassState = {
  desks: string[][]; mode: Mode; limitEnabled: boolean; proximityEnabled: boolean; lastRoll: string | null; history: Roll[]
  historyResetVersion?: number
}
export function initialState(): ClassState {
  return { desks: initialDesks.map(d => [...d]), mode: 'campur', limitEnabled: true, proximityEnabled: false, lastRoll: null, history: [], historyResetVersion: 1 }
}
export function resetLegacyHistory(state: ClassState): ClassState {
  if ((state.historyResetVersion ?? 0) >= 1) return state
  return { ...state, history: [], historyResetVersion: 1 }
}
export function upgradeRoster(state: ClassState): ClassState {
  if (state.desks.some(desk => desk.includes('Husna'))) return state
  const emptySeat = state.desks.findIndex(desk => desk.length === 1)
  if (emptySeat < 0) throw new Error('Kursi kosong untuk Husna tidak ditemukan.')
  const desks = state.desks.map((desk, i) => i === emptySeat ? [...desk, 'Husna'] : [...desk])
  return { ...state, desks }
}
export function jakartaToday(): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(new Date())
}
export function nextMonth(date: string): string {
  const [y,m,d] = date.split('-').map(Number)
  const first = new Date(Date.UTC(y,m,1))
  const last = new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate()
  return new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth(),Math.min(d,last))).toISOString().slice(0,10)
}
function shuffle<T>(input: T[]): T[] {
  const a = [...input]
  for (let i=a.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1))
    ;[a[i],a[j]] = [a[j],a[i]]
  }
  return a
}
export function nearbyDesks(desks: string[][]): boolean {
  const a = desks.findIndex(d => d.includes('Balqis'))
  const b = desks.findIndex(d => d.includes('Azka'))
  if (a < 0 || b < 0 || a === b) return false
  return Math.abs(Math.floor(a / 4) - Math.floor(b / 4)) <= 1 &&
    Math.abs(a % 4 - b % 4) <= 1
}
export function validPairing(desks: string[][]): boolean {
  return !desks.some(desk => desk.includes('Azka') && desk.includes('Hidayat'))
}
export function makeDesks(mode: Mode, previous: string[][], proximityEnabled = false): string[][] {
  const old = new Map(previous.flatMap((desk,i) => desk.map(name => [name,i] as const)))
  for (let attempt=0;attempt<10000;attempt++) {
    const b = shuffle(boys), g = shuffle(girls)
    let pairs: string[][]
    if (mode === 'campur') {
      pairs = g.map((name,i) => [b[i],name])
    } else {
      pairs = []
      for (let i=0;i<b.length;i+=2) pairs.push(b.slice(i,i+2))
      for (let i=0;i<g.length;i+=2) pairs.push(g.slice(i,i+2))
    }
    const desks = shuffle(pairs).map(pair => shuffle(pair))
    if (!validPairing(desks)) continue
    if (proximityEnabled && !nearbyDesks(desks)) continue
    if (desks.every((desk,i) => desk.every(name => old.get(name) !== i))) return desks
  }
  throw new Error('Susunan baru belum dapat dibuat. Silakan coba lagi.')
}
