import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export function readRun(csv) {
  const [header, ...data] = csv
    .replace(/^\uFEFF/, '')
    .trimEnd()
    .split(/\r?\n/)
  const invalid = () => {
    throw new Error('Expected one unedited Circuit Detective CSV export per player.')
  }
  if (
    header !== 'case_id,visible_seconds,completed,seconds_to_first_measurement' ||
    data.length !== 7
  )
    invalid()
  const valid = (s) => /^\d{1,9}(?:\.\d)?$/.test(s)
  return data.map((line, i) => {
    const fields = line.split(',')
    const [id, time, done, first] = fields
    if (
      fields.length !== 4 ||
      id !== String(i) ||
      !valid(time) ||
      !/^[01]$/.test(done) ||
      (first !== '' && (i !== 0 || !valid(first) || Number(first) > Number(time)))
    )
      invalid()
    return { time: Number(time), done: done === '1', first: first === '' ? null : Number(first) }
  })
}

function median(values) {
  if (!values.length) return null
  values.sort((a, b) => a - b)
  const mid = Math.floor(values.length / 2)
  return Number(((values[mid] + values[Math.floor((values.length - 1) / 2)]) / 2).toFixed(2))
}

export function summarize(runs) {
  const full = runs.filter((rows) => rows.every((row) => row.done))
  const readings = runs.map((rows) => rows[0].first).filter((x) => x !== null)
  return {
    runs: runs.length,
    incomplete: runs.length - full.length,
    completed: full.length,
    medianVisibleSecondsForCompleteRuns: median(
      full.map((rows) => rows.reduce((s, row) => s + row.time, 0)),
    ),
    firstReadings: readings.length,
    medianSecondsToFirstMeasurement: median(readings),
    cases: Array.from({ length: 7 }, (_, id) => {
      const times = runs.filter((rows) => rows[id].done).map((rows) => rows[id].time)
      return { id, completed: times.length, medianSecondsWhenCompleted: median(times) }
    }),
  }
}

if (import.meta.main) {
  const dir = process.argv[2] ?? 'playtests-private'
  try {
    const files = readdirSync(dir, { withFileTypes: true }).filter(
      (f) => f.isFile() && /\.csv$/i.test(f.name),
    )
    if (!files.length) throw new Error()
    const runs = files.map((f) => readRun(readFileSync(join(dir, f.name), 'utf8')))
    console.log(JSON.stringify(summarize(runs), null, 2))
  } catch {
    console.error(
      'Check the folder and its CSV files. Use only original exports, one per run. No results generated.',
    )
    process.exitCode = 1
  }
}
