import type { PlayClock } from '../game/playtest'
export function PlaytestReport({
  clock,
  done,
  exit,
  resume,
}: {
  clock: PlayClock
  done: number[]
  exit: () => void
  resume: () => void
}) {
  const { first, rows, total, csv, stopped } = clock.report(done)
  function download() {
    const link = document.createElement('a')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    link.href = url
    link.download = 'circuit-playtest.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }
  return (
    <>
      <p>
        {stopped ? 'Timer stopped.' : 'Paused while this report is open.'} Time excludes hidden tabs
        and sandbox. It includes thinking time and any unattended time in a visible tab.
      </p>
      <table>
        <caption>
          {Math.floor(total / 60)} min {total % 60} sec · {rows.filter((r) => r.finished).length}/7
          completed
        </caption>
        <thead>
          <tr>
            <th>Case</th>
            <th>Seconds</th>
            <th>Done</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.caseId}>
              <td>
                {r.caseId}. {r.name}
              </td>
              <td>{r.seconds}</td>
              <td>{r.finished ? 'Yes' : 'No'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>First measurement in Case 00 · {first ? first + ' s' : 'pending'}</p>
      <button className="secondary" onClick={download}>
        Download CSV
      </button>
      {!stopped && (
        <button className="primary" onClick={resume}>
          Resume playtest
        </button>
      )}
      <p>Exiting clears this temporary run. Download first to keep the report.</p>
      <button className="secondary" onClick={exit}>
        Exit and restore my progress
      </button>
    </>
  )
}
