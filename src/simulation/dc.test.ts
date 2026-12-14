import { expect, test } from 'vitest'
import { eliminate, load, network, sample, solve } from './dc'
test('supply, scaling and power', () => {
  const a = sample(load(100), 2.5),
    b = sample(load(1000), 2.5)
  expect(a.amps / b.amps).toBeCloseTo(10)
  expect(a.watts).toBeCloseTo(0.0625, 10)
  expect(sample(load(200), 5).amps).toBeCloseTo(a.amps, 10)
})
test('series voltage and parallel current conserve energy', () => {
  const a = sample(load(100, 200, 'Series'), 3),
    b = sample(load(100, 200, 'Parallel'), 3)
  expect(a.nodes.get('M')).toBeCloseTo(2, 10)
  expect(a.branch[0].volts + a.branch[1].volts).toBeCloseTo(3, 10)
  expect(b.amps).toBeCloseTo(0.045, 10)
  expect(b.watts).toBeCloseTo(0.135, 10)
  expect(a.branch[0].amps).toBeCloseTo(a.branch[1].amps, 10)
})
test('unit excitation at zero, open and floating islands', () => {
  const a = sample(load(100), 0)
  expect(a.req).toBe(100)
  expect(a.amps).toBe(0)
  const g = solve({ p: 'P', n: 'N', links: [{ id: 'R', a: 'X', b: 'Y', ohm: 100 }] }, 2)
  expect(g.open).toBe(true)
  expect(g.floating).toEqual(['X', 'Y'])
  expect(g.nodes.has('X')).toBe(false)
  expect(g.amps).toBe(0)
})
test('invalid circuits and singular systems fail explicitly', () => {
  for (const r of [0, -1, NaN, Infinity, 10001]) expect(() => sample(load(r), 2)).toThrow()
  expect(() => sample(load(100), NaN)).toThrow()
  expect(() => solve({ ...network(load(100)), n: 'P' }, 2)).toThrow(/Short/)
  expect(() =>
    eliminate([
      [1, 1, 0],
      [2, 2, 0],
    ]),
  ).toThrow(/Singular/)
})
