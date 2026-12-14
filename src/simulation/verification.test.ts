import { expect, test } from 'vitest'
import { fmt, load, sample, solve } from './dc'
import { infer, measure, reading, survivors, verdict } from '../game/evidence'
import { fresh } from '../game/session'

test('an unbalanced bridge satisfies both independent node equations', () => {
  const g = solve(
    {
      p: 'P',
      n: 'N',
      links: [
        { id: 'a', a: 'P', b: 'L', ohm: 100 },
        { id: 'b', a: 'L', b: 'N', ohm: 100 },
        { id: 'c', a: 'P', b: 'R', ohm: 100 },
        { id: 'd', a: 'R', b: 'N', ohm: 200 },
        { id: 'e', a: 'L', b: 'R', ohm: 100 },
      ],
    },
    2.6,
  )
  // With conductances scaled by 100: 3L-R=2.6, 2.5R-L=2.6
  expect(g.nodes.get('L')).toBeCloseTo(1.4, 10)
  expect(g.nodes.get('R')).toBeCloseTo(1.6, 10)
  expect(g.branch[4].amps).toBeCloseTo(-0.002, 10)
  expect(g.amps).toBeCloseTo(0.022, 10)
  expect(g.watts).toBeCloseTo(0.0572, 10)
})
test('minuscule branch drops still display as nonzero', () => {
  const min = sample(load(10, 1000, 'Series'), 0.1).branch[0].volts
  expect(Number(fmt(min))).toBeGreaterThan(0)
  expect(fmt(0)).toBe('0')
})
test('reversing leads changes sign only', () => {
  const c = load(200, 200, 'Parallel')
  expect(reading(c, 3, 'I', 'R2', true)).toBeCloseTo(-15)
  expect(reading(c, 3, 'V', 'R2', true)).toBeCloseTo(-3)
  expect(sample(c, 3).watts).toBeCloseTo(0.09)
})
test('inferred interval conservatively contains both physical limits', () => {
  const row = measure(4, { ...fresh(4, 0), v: 1 }).rows![0]
  const [lo, hi] = infer(row).split(' ')[0].split('–').map(Number)
  expect(lo).toBeLessThanOrEqual(1000 / (row.value + row.bound))
  expect(hi).toBeGreaterThanOrEqual(1000 / (row.value - row.bound))
})
test('two identical voltages cannot complete the sweep, zero contributes no evidence', () => {
  let s = { ...fresh(5), step: 1 }
  for (const v of [2.5, 2.5, 0]) s = { ...s, ...measure(5, { ...s, v }) }
  expect(survivors(5, s.rows)).toEqual([0, 1, 2])
  expect(verdict(5, { ...s, marked: [0, 1, 2], cite: 0 }).step).toBeUndefined()
  s = { ...s, ...measure(5, { ...s, v: 5 }) }
  expect(verdict(5, { ...s, marked: [0, 1, 2] }).step).toBe(2)
})
