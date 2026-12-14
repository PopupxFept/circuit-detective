import test from 'node:test'
import assert from 'node:assert/strict'
import { readRun, summarize } from './playtests.mjs'

const fixture = (duration, complete, first = '') =>
  [
    'case_id,visible_seconds,completed,seconds_to_first_measurement',
    ...Array.from({ length: 7 }, (_, i) =>
      [i, duration, i < complete ? 1 : 0, i === 0 ? first : ''].join(','),
    ),
  ].join('\r\n')

test('Aggregate completed attempts separately and include zero time readings', () => {
  const stats = summarize([
    readRun(fixture(10, 7, 0)),
    readRun(fixture(20, 7, 4)),
    readRun(fixture(99, 0)),
  ])
  assert.equal(stats.incomplete, 1)
  assert.equal(stats.medianSecondsToFirstMeasurement, 2)
  assert.equal(stats.medianVisibleSecondsForCompleteRuns, 105)
  assert.equal(stats.cases[6].medianSecondsWhenCompleted, 15)
  assert.equal(summarize([readRun(fixture(5, 2))]).medianVisibleSecondsForCompleteRuns, null)
})

test('Reject extra fields, wrong row IDs, impossible timing and nonnumeric input', () => {
  const raw = fixture(6, 7, 2)
  for (const csv of [
    raw + ',extra',
    raw.replace('2,6,', '1,6,'),
    fixture(6, 7, 7),
    fixture('=1', 7),
  ]) {
    assert.throws(() => readRun(csv))
  }
})
