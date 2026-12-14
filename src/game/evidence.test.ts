import { test, expect } from 'vitest'
import { fresh } from './session'
import { groups, measure, reading, survivors, verdict, remaining } from './evidence'
test('51 sweeps and two service probes', () => {
  for (let j = 0; j <= 50; j++) {
    const v = j / 10
    const pairs = new Set<string>()
    for (const c of groups[5]) {
      expect(reading(c, v, 'I', 'Terminals')).toBeCloseTo(v * 10, 10)
      pairs.add(['I', 'V'].map((m) => reading(c, v, m, 'R1')).join('/'))
    }
    expect(pairs.size).toBe(j ? 3 : 1)
  }
})
test('noise never excludes its own source and replay is stable', () => {
  for (const id of [4, 6])
    for (const v of id === 4 ? [1, 2.5] : [3])
      for (const fine of [true, false])
        for (let seed = 0; seed < 100; seed++) {
          const s = { ...fresh(id, seed * 40000000), target: seed % groups[id].length, v, fine }
          const rows = measure(id, s).rows!
          expect(measure(id, s).rows).toEqual(rows)
          const choices = survivors(id, rows)
          expect(choices).toContain(s.target)
          if (id === 4 && fine) expect(choices).toHaveLength(1)
          if (id === 6) expect(choices).toEqual(s.target === 3 ? [3] : [0, 1, 2])
        }
})
test('credit guard, no leaked service readings, correct sets only', () => {
  let s = { ...fresh(6), step: 1, target: 1, fine: true }
  expect(measure(6, { ...s, point: 'R1' }).rows).toBeUndefined()
  s = { ...s, ...measure(6, s) }
  expect(remaining(s)).toBe(1)
  expect(measure(6, s).rows).toBeUndefined()
  expect(verdict(6, { ...s, marked: [1] }).step).toBeUndefined()
  expect(verdict(6, { ...s, marked: [0, 1, 2] }).step).toBe(2)
})
