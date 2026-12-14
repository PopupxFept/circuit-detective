import { cases } from './session'

// Optional observer mode. Only durations and completion flags are exported.
// Keeping the clock outside React rendering avoids resampling on slider input.
export class PlayClock {
  private totals = cases.slice(0, 7).map(() => 0)
  private current = -1
  private since = 0
  private firstReading: number | null = null
  private stopped = false
  private completedAtFinish: number[] | null = null
  private now: () => number

  constructor(now = () => performance.now()) {
    this.now = now
  }

  switchTo(id: number) {
    const at = this.now()
    if (this.current >= 0) this.totals[this.current] += Math.max(0, at - this.since)
    this.current = !this.stopped && id >= 0 && id < 7 ? id : -1
    this.since = at
  }

  markReading() {
    if (this.firstReading !== null || this.current !== 0) return
    this.switchTo(0)
    this.firstReading = this.totals[0]
  }

  finish(done: number[]) {
    if (this.stopped) return
    this.switchTo(-1)
    this.completedAtFinish = [...done]
    this.stopped = true
  }

  report(done: number[]) {
    this.switchTo(this.current)
    const rows = this.totals.map((ms, i) => ({
      name: cases[i][0],
      caseId: i,
      seconds: Number((ms / 1000).toFixed(1)),
      finished: (this.completedAtFinish ?? done).includes(i),
    }))
    const first = this.firstReading === null ? '' : (this.firstReading / 1000).toFixed(1)
    const csv = [
      'case_id,visible_seconds,completed,seconds_to_first_measurement',
      ...rows.map((r) =>
        [r.caseId, r.seconds, Number(r.finished), r.caseId === 0 ? first : ''].join(','),
      ),
    ].join('\r\n')
    return {
      first,
      rows,
      csv,
      total: Math.round(this.totals.reduce((a, b) => a + b, 0) / 1000),
      stopped: this.stopped,
    }
  }
}
