import { Activity, Maximize, Minimize, RotateCcw, Plus, Minus, Zap, LockKeyhole } from 'lucide-react'
import { useState, type ReactNode, type CSSProperties } from 'react'
import { fmt, sample, type Load } from '../simulation/dc'

export function Bench({
  children,
  retry,
  title = 'Circuit bench',
}: {
  children: ReactNode
  retry: () => void
  title?: string
}) {
  const [big, expand] = useState(false)
  return (
    <section
      className={'bench ' + (big ? 'large' : '')}
      onKeyDown={(e) => {
        if (e.key === 'Escape') expand(false)
      }}
    >
      <div className="toolbar">
        <Activity size={19} />
        <strong>{title}</strong>
        <span className="live">
          <i />
          Live
        </span>
        <button className="icon" title="Restart case" aria-label="Restart case" onClick={retry}>
          <RotateCcw size={17} />
        </button>
        <button
          className="icon"
          title="Toggle bench size"
          aria-label="Toggle bench size"
          aria-pressed={big}
          onClick={() => expand(!big)}
        >
          {big ? <Minimize size={18} /> : <Maximize size={18} />}
        </button>
      </div>
      {children}
    </section>
  )
}

export function Circuit({
  name,
  c,
  v,
  show = false,
  reveal = false,
  readout,
  probe,
}: {
  name: string
  c: Load
  v: number
  show?: boolean
  reveal?: boolean
  readout?: ReactNode
  probe?: (name: string) => void
}) {
  const data = sample(c, v)
  const [info, inspect] = useState('')
  const detail = (id: string) => {
    if (probe) {
      probe(id)
      return
    }
    inspect(info === id ? '' : id)
  }
  const speed = (i: number) =>
    ({
      '--speed': (i ? Math.min(14, Math.max(0.35, 0.036 / Math.abs(i))) : 0) + 's',
    }) as CSSProperties
  const visible = show || reveal
  const parts = c.kind === 'Parallel'
  return (
    <div
      className={'circuit ' + (name === 'B' ? 'amber' : '')}
      style={visible ? speed(data.amps) : {}}
    >
      <div className="cname">
        <span>{name}</span>
        {name === 'X' ? 'Test circuit' : 'Circuit ' + name}
      </div>
      <div className={'schema ' + (visible && data.amps ? 'running' : '')}>
        <div className="track" aria-hidden="true">
          <div />
          <div />
        </div>
        <button
          className="supply"
          aria-label={fmt(v) + ' V · inspect supply terminals'}
          onClick={() => detail('Terminals')}
        >
          <b>
            <Plus size={13} />
          </b>
          <Zap size={16} fill="currentColor" />
          {fmt(v)} V
          <b>
            <Minus size={13} />
          </b>
        </button>
        <div className={'device ' + (reveal ? 'opened' : 'sealed')}>
          <i />
          <i />
          <i />
          <i />
          {!reveal ? (
            <button
              className="secret"
              aria-label="? Sealed · inspect module"
              onClick={() => inspect(info === 'box' ? '' : 'box')}
            >
              <strong>?</strong>
              <small>
                <LockKeyhole size={11} /> SEALED
              </small>
            </button>
          ) : (
            <div className={'paths ' + c.kind}>
              {data.branch.map((e) => (
                <button
                  key={e.id}
                  onClick={() => detail(e.id)}
                  style={speed(e.amps)}
                  title={'Inspect ' + e.id}
                >
                  <span>{e.id}</span>
                  <strong>{e.ohm} Ω</strong>
                  {parts && <em>{fmt(e.amps * 1000)} mA</em>}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="readout">
        {readout ?? (
          <>
            <span>Current</span>
            <b>
              {show ? fmt(data.amps * 1000) : '— —'} <small>mA</small>
            </b>
          </>
        )}
      </div>
      {reveal && (
        <div className="power">
          {fmt(data.req)} Ω · {fmt(data.watts * 1000)} mW
        </div>
      )}
      {info && !probe && (
        <button className="info" onClick={() => inspect('')}>
          {info === 'box' && !reveal
            ? 'Hidden load. Take a measurement to learn more.'
            : info === 'Terminals' || info === 'box'
              ? 'DC supply · + left, − right'
              : data.branch
                  .filter((e) => e.id === info)
                  .map((e) => e.id + ' · ' + fmt(e.volts) + ' V · ' + fmt(e.amps * 1000) + ' mA')
                  .join('')}{' '}
          ×
        </button>
      )}
    </div>
  )
}

export function Plot({ lines, v }: { lines: { name: string; c: Load }[]; v: number }) {
  const [muted, mute] = useState<string[]>([])
  const peak = Math.max(...lines.map((l) => sample(l.c, 5).amps * 1000))
  return (
    <div className="plot">
      <strong>Current vs voltage</strong>
      <div className="legend">
        {lines.map(({ name, c }, i) => (
          <button
            key={name}
            style={{ color: ['var(--a)', 'var(--b)', 'var(--focus)'][i] }}
            aria-pressed={!muted.includes(name)}
            onClick={() =>
              mute(muted.includes(name) ? muted.filter((x) => x !== name) : [...muted, name])
            }
          >
            {name} · {fmt(sample(c, v).amps * 1000)} mA
          </button>
        ))}
      </div>
      <svg
        viewBox="0 0 440 138"
        role="img"
        aria-label={
          'Current from 0 to ' +
          fmt(peak) +
          ' mA as voltage increases from 0 to 5 volts. Values at ' +
          v +
          ' volts in legend.'
        }
      >
        {[0, 1, 2, 3, 4, 5].map((x) => (
          <g key={x}>
            <path d={'M' + (60 + x * 72) + ' 10v102'} stroke="#344250" />
            <text x={60 + x * 72} y="132" textAnchor="middle">
              {x} V
            </text>
          </g>
        ))}
        {[0, 0.5, 1].map((y) => (
          <g key={y}>
            <path d={'M60 ' + (112 - 102 * y) + 'h360'} stroke="#344250" />
            <text x="54" y={116 - 102 * y} textAnchor="end">
              {fmt(peak * y, 1)}
            </text>
          </g>
        ))}
        {lines.map(({ c, name }, i) => {
          if (muted.includes(name)) return null
          const y = (x: number) => 112 - (102 * sample(c, x).amps * 1000) / peak
          const color = ['var(--a)', 'var(--b)', 'var(--focus)'][i]
          return (
            <g key={name}>
              <path
                d={'M60 112L420 ' + y(5)}
                stroke={color}
                strokeWidth={3}
                strokeDasharray={['', '9 6', '2 7'][i]}
              />
              <circle
                cx={60 + 72 * v}
                cy={y(v)}
                r={5 + i * 2}
                fill="none"
                stroke={color}
                strokeWidth="2"
              />
            </g>
          )
        })}
      </svg>
      <small>mA ↑ · Voltage → · Select a label to toggle a line.</small>
    </div>
  )
}
