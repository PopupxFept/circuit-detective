import { type Load, sample, fmt } from '../simulation/dc'
import { type RecordRow } from '../game/session'
import { prediction, describe } from '../game/evidence'
export function ResistancePlot({ c, v }: { c: Load; v: number }) {
  const current = (r: number) => sample({ ...c, r }, v).amps * 1000
  const high = current(10),
    low = current(1000)
  // Use a log resistance axis to make a 100-fold range legible.
  const x = (r: number) => 65 + Math.log10(r / 10) * 172
  const y = (i: number) => 118 - ((i - low) * 104) / (high - low || 1)
  const points = Array.from({ length: 101 }, (_, i) => 10 * Math.pow(100, i / 100))
  return (
    <div className="plot">
      <strong>Current vs R1 · {v} V</strong>
      <p className="small">R1 on a log scale. Supply and any second resistor stay fixed.</p>
      <svg
        viewBox="0 0 440 148"
        role="img"
        aria-label={'From ' + fmt(high) + ' mA at 10 ohms to ' + fmt(low) + ' mA at 1,000 ohms.'}
      >
        {[10, 30, 100, 300, 1000].map((r) => (
          <g key={r}>
            <path d={'M' + x(r) + ' 14v104'} stroke="#344250" />
            <text x={x(r)} y="139" textAnchor="middle">
              {r} Ω
            </text>
          </g>
        ))}
        {[...new Set([high, (high + low) / 2, low])].map((i) => (
          <g key={i}>
            <path d={'M65 ' + y(i) + 'h345'} stroke="#344250" />
            <text x="59" y={y(i) + 4} textAnchor="end">
              {fmt(i, 1)}
            </text>
          </g>
        ))}
        <polyline
          points={points.map((r) => x(r) + ',' + y(current(r))).join(' ')}
          stroke="var(--a)"
          strokeWidth="2"
          fill="none"
        />
        <circle cx={x(c.r)} cy={y(current(c.r))} r={5} fill="var(--focus)" />
      </svg>
      <small>
        {c.r} Ω → {fmt(current(c.r))} mA total
      </small>
    </div>
  )
}
export function RangePlot({ row, group }: { row: RecordRow; group: Load[] }) {
  const lo = row.value - row.bound,
    hi = row.value + row.bound
  const values = group.map((c) => prediction(c, row))
  const min = Math.min(lo, ...values),
    max = Math.max(hi, ...values)
  const position = (x: number) => ((x - min) * 94) / (max - min) + 3
  return (
    <div className="range">
      <p>
        Shaded range · {fmt(lo)} to {fmt(hi)} mA
      </p>
      {values.map((x, i) => (
        <div key={i} className="branch">
          <span>{describe(group[i])}</span>
          <div>
            <i style={{ left: position(lo) + '%', width: position(hi) - position(lo) + '%' }} />
            <b style={{ left: position(x) + '%' }} />
          </div>
        </div>
      ))}
      <small>Each marker is a predicted current. Does it fit inside the band?</small>
    </div>
  )
}
