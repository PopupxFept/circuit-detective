import { type Load, load, fmt, sample } from '../simulation/dc'
export const cases = [
  ['The Mystery', 'Two sealed circuits. Same voltage. What’s happening inside?'],
  [
    'Same Voltage, Different Current',
    'Change one variable at a time. Can you make the currents match?',
  ],
  [
    'The Hidden Circuit',
    'Which load is behind the seal? Choose a tool that can tell the candidates apart.',
  ],
  ['One Circuit, Many Paths', 'Keep both resistors. Change only the connections.'],
  [
    'The Measurement Challenge',
    'Four credits. Three suspects. How precise does your reading need to be?',
  ],
  ['The Impossible Circuit', 'Can a different voltage expose the wiring inside?'],
  ['The Final Investigation', 'Plan a measurement and defend exactly what the evidence supports.'],
  ['Sandbox', 'Build, measure and compare a circuit with a saved reference.'],
]
export type RecordRow = {
  probe: string
  v: number
  value: number
  unit: string
  bound: number
  cost: number
  detail: string
}
export type Session = {
  pin?: Load
  pinV?: number
  step: number
  guess: string
  answer: string
  note: string
  v: number
  left: Load
  right: Load
  rows: RecordRow[]
  target: number
  seed: number
  mode: string
  point: string
  fine: boolean
  marked: number[]
  cite: number
  reverse: boolean
}
export type Change = (updates: Partial<Session>) => void
export type Game = { id: number; s: Session; set: Change; next: () => void; retry: () => void }
export const fresh = (id: number, seed = Date.now() >>> 0): Session => ({
  step: 0,
  guess: '',
  answer: '',
  note: '',
  v: [2.5, 2.5, 2, 3, 1, 2.5, 3, 2.5][id],
  left: load(100, 200, id === 3 ? 'Series' : 'Single'),
  right: load(1000),
  rows: [],
  target: [0, 0, 1, 0, seed % 3, seed % 3, seed % 3, 0][id],
  seed,
  mode: 'I',
  point: 'Terminals',
  fine: false,
  marked: [],
  cite: -1,
  reverse: false,
})
export const display = (r: RecordRow) =>
  fmt(r.value, 3) + ' ' + r.unit + (r.bound ? ' ± ' + fmt(r.bound) + ' ' + r.unit : '')
export function snapshot(c: Load, v: number, probe: string): RecordRow {
  const a = sample(c, v)
  return {
    probe,
    v,
    value: a.amps * 1000,
    unit: 'mA',
    bound: 0,
    cost: 0,
    detail: c.kind + ' · ' + fmt(a.req) + ' Ω · ' + fmt(a.watts * 1000) + ' mW',
  }
}
export const key = 'circuit-detective:reference-1'
export type Save = { id: number; sessions: Record<number, Session>; done: number[]; still: boolean }
export const newSave = (): Save => ({ id: 0, sessions: {}, done: [], still: false })
// A stale or damaged local save must never create an invalid meter target.
function validSession(id: number, s: Session) {
  const candidates = [0, 0, 3, 0, 3, 3, 4, 0][id]
  const lastStep = [2, 4, 2, 4, 2, 4, 3, 0][id]
  if (
    !Number.isInteger(id) ||
    !cases[id] ||
    !Number.isInteger(s.step) ||
    s.step < 0 ||
    s.step > lastStep
  )
    return false
  if (!Number.isInteger(s.target) || s.target < 0 || s.target >= Math.max(candidates, 1)) return false
  if (
    !Number.isInteger(s.seed) ||
    ![s.guess, s.answer, s.note].every((x) => typeof x === 'string') ||
    typeof s.reverse !== 'boolean' ||
    typeof s.fine !== 'boolean' ||
    !['I', 'V'].includes(s.mode)
  )
    return false
  if (
    !Array.isArray(s.marked) ||
    new Set(s.marked).size !== s.marked.length ||
    s.marked.some((x) => !Number.isInteger(x) || x < 0 || x >= candidates)
  )
    return false
  const probes =
    id === 7 || id === 3
      ? s.left.kind === 'Single'
        ? ['Terminals', 'R1']
        : ['Terminals', 'R1', 'R2']
      : id === 5 && s.step >= 3
        ? ['Terminals', 'R1']
        : ['Terminals']
  if (
    !probes.includes(s.point) ||
    !Array.isArray(s.rows) ||
    !Number.isInteger(s.cite) ||
    s.cite < -1 ||
    s.cite >= s.rows.length
  )
    return false
  if (candidates && s.rows.length > 0 && s.cite === -1) return false
  if (
    s.rows.some(
      (r) =>
        !Number.isFinite(r.value) ||
        !Number.isFinite(r.v) ||
        r.v < 0 ||
        r.v > 5 ||
        !['mA', 'V'].includes(r.unit) ||
        typeof r.detail !== 'string' ||
        !Number.isFinite(r.bound) ||
        r.bound < 0 ||
        ![0, 1, 3].includes(r.cost) ||
        typeof r.probe !== 'string' ||
        (candidates > 0 && !probes.includes(r.probe)),
    )
  )
    return false
  for (const c of [s.left, s.right, ...(s.pin ? [s.pin] : [])]) {
    if (
      !['Single', 'Series', 'Parallel'].includes(c.kind) ||
      ![c.r, c.s].every((x) => Number.isFinite(x) && x >= 10 && x <= 10000)
    )
      return false
    sample(c, s.v)
  }
  if (s.pin) sample(s.pin, s.pinV!)
  return true
}
export function restore(): Save {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (
      data &&
      Number.isInteger(data.id) &&
      cases[data.id] &&
      Array.isArray(data.done) &&
      data.done.every((id: number) => Number.isInteger(id) && id >= 0 && id < 7) &&
      typeof data.still === 'boolean' &&
      data.sessions &&
      typeof data.sessions === 'object' &&
      Object.entries(data.sessions as Save['sessions']).every(([key, s]) =>
        validSession(Number(key), s),
      )
    )
      return data
  } catch {
    /* Storage can be unavailable on local files. */
  }
  return newSave()
}
