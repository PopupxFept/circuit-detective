import { test, expect } from 'vitest'
import { PlayClock } from './playtest'
test('observer time excludes hidden periods, reports and sandbox, and stops on finish', () => {
  let time = 100
  const t = new PlayClock(() => time)
  t.switchTo(0)
  time += 1200
  t.markReading()
  time += 200
  t.markReading()
  t.switchTo(-1)
  time += 8000
  t.switchTo(1)
  time += 400
  t.switchTo(7)
  time += 3000
  t.switchTo(0)
  time += 600
  t.finish([0])
  time += 6000
  t.switchTo(3)
  time += 1000
  t.finish([1, 2])
  const report = t.report([1])
  expect(report.first).toBe('1.2')
  expect(report.rows.map((r) => r.seconds)).toEqual([2, 0.4, 0, 0, 0, 0, 0])
  expect(report.csv.split('\r\n')[1]).toBe('0,2,1,1.2')
  expect(report.rows[1].finished).toBe(false)
})
