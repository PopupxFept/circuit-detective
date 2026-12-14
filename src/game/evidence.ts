import { fmt, load, sample, type Load } from '../simulation/dc'
import type { Session, RecordRow } from './session'
export const groups: Record<number, Load[]> = {
  2: [load(100), load(100, 100, 'Series'), load(400)],
  4: [load(100), load(105), load(150)],
  5: [load(100), load(50, 50, 'Series'), load(200, 200, 'Parallel')],
  6: [load(120), load(60, 60, 'Series'), load(240, 240, 'Parallel'), load(150)],
}
export const describe = (c: Load) =>
  c.kind === 'Single'
    ? c.r + ' Ω'
    : c.r + (c.kind === 'Series' ? ' + ' : ' ∥ ') + c.s + ' Ω · ' + c.kind.toLowerCase()
export function reading(c: Load, v: number, mode: string, point: string, reverse = false) {
  const a = sample(c, v)
  const part = point === 'Terminals' ? a : a.branch.find((e) => e.id === point)
  if (!part) throw Error('No accessible probe')
  return (mode === 'I' ? part.amps * 1000 : part.volts) * (reverse ? -1 : 1)
}
export const remaining = (s: Session) => 4 - s.rows.reduce((sum, x) => sum + x.cost, 0)
export function instrument(id: number, s: Session) {
  const noisy = id === 4 || id === 6
  const paid = noisy && s.mode === 'I'
  const q = !paid ? 0 : s.fine ? 0.1 : 0.2
  const e = !paid ? 0 : s.fine ? 0.15 : 0.7
  const cost = !noisy ? 0 : paid && s.fine ? 3 : 1
  return { e, q, bound: e + q / 2, cost }
}
export function measure(id: number, s: Session): Partial<Session> {
  const { e, q, bound, cost } = instrument(id, s)
  if (cost > remaining(s)) return { note: 'Not enough credits. Change mode or review your evidence.' }
  if (s.point !== 'Terminals' && !(id === 5 && s.step === 3 && s.point === 'R1'))
    return { note: 'This probe is still sealed.' }
  const c = groups[id][s.target]
  const mu = reading(c, s.v, s.mode, s.point)
  // A deterministic, bounded draw per paid current reading. Re-rendering never re-rolls a reading.
  const seed = q ? (Math.imul(s.seed, 1664525) + 1013904223) >>> 0 : s.seed
  const noise = e * ((2 * seed) / 4294967296 - 1)
  const value = q ? Number((Math.round((mu + noise) / q) * q).toFixed(3)) : mu
  const row = {
    v: s.v,
    value,
    bound,
    cost,
    unit: s.mode === 'I' ? 'mA' : 'V',
    probe: s.point,
    detail:
      (s.mode === 'I' ? 'Ammeter' : 'Voltmeter') +
      (q ? ' · ' + (s.fine ? 'precision' : 'quick') + ' · step ' + q + ' mA' : ' · ideal'),
  }
  return { rows: [...s.rows, row], seed, note: '', cite: s.rows.length, marked: [] }
}
export const prediction = (c: Load, r: RecordRow) =>
  reading(c, r.v, r.unit === 'V' ? 'V' : 'I', r.probe)
export const fits = (c: Load, r: RecordRow) => Math.abs(prediction(c, r) - r.value) <= r.bound + 1e-10
export const survivors = (id: number, rows: RecordRow[]) =>
  groups[id].flatMap((c, i) => (rows.every((r) => fits(c, r)) ? [i] : []))
export function infer(row: RecordRow) {
  if (row.probe !== 'Terminals' || row.unit !== 'mA' || !row.v || row.value <= row.bound) return ''
  const r = (i: number) => (1000 * row.v) / i
  // Round the interval outward so that formatting cannot narrow the evidence.
  return row.bound
    ? Math.floor(10 * r(row.value + row.bound)) / 10 +
        '–' +
        Math.ceil(10 * r(row.value - row.bound)) / 10 +
        ' Ω'
    : fmt(r(row.value), 1) + ' Ω'
}
export function verdict(id: number, s: Session): Partial<Session> {
  const internal = id === 5 && s.step === 3
  const external = id === 5 && !internal
  const row = s.rows[s.cite]
  const fail = (note: string) => ({ note })
  if (!row) return fail('Take a reading and select it as evidence.')
  if (external && new Set(s.rows.filter((r) => r.v > 0 && r.unit === 'mA').map((r) => r.v)).size < 2)
    return fail('Measure terminal current at two different positive voltages.')
  if (!internal && (row.unit !== 'mA' || row.v === 0))
    return fail('Cite a current reading at a nonzero supply. Select its row below the circuit.')
  if (internal && (row.probe !== 'R1' || !row.v))
    return fail('Select a reading on R1 at a positive supply.')
  const valid = survivors(id, s.rows)
  if (!valid.length) return fail('Readings conflict. Restart to check the setup.')
  const bad = s.marked.find((i) => !valid.includes(i))
  if (bad !== undefined) {
    const c = groups[id][bad]
    const k = s.rows.findIndex((r) => !fits(c, r))
    return fail(
      'Check row #' +
        (k + 1) +
        '. ' +
        describe(c) +
        ' predicts ' +
        fmt(prediction(c, s.rows[k])) +
        ' ' +
        s.rows[k].unit +
        ', outside the reading’s range.',
    )
  }
  if (valid.length !== s.marked.length)
    return fail('Another candidate also fits every row. Compare the predictions below the circuit.')
  if (internal && valid.length > 1)
    return fail('Still a tie. Change the R1 meter mode to separate the remaining designs.')
  if (!external && !internal && groups[id].every((c) => fits(c, row)))
    return fail('Cite a row that excludes at least one candidate.')
  return { step: s.step + 1, answer: '', note: '' }
}
