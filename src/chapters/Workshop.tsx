import { useState } from 'react'
import { ResistancePlot } from '../components/Charts'
import { Bench, Circuit, Plot } from '../components/Bench'
import { Slider, Panel, Choices, Quiz, Action } from '../components/Kit'
import { type Game, snapshot } from '../game/session'
import { sample, fmt, type Wiring, type Load } from '../simulation/dc'
import { describe, reading } from '../game/evidence'
import { Meter } from './Mystery'
function Breakdown({ c, v }: { c: Load; v: number }) {
  const a = sample(c, v)
  const series = c.kind === 'Series'
  return (
    <div className="records">
      <h3>{series ? 'Voltage drops' : c.kind === 'Parallel' ? 'Branch currents' : 'Load current'}</h3>
      {a.branch.map((e, i) => {
        const amount = series ? e.volts : e.amps * 1000
        const total = series ? v : a.amps * 1000
        return (
          <div key={e.id} className="branch">
            <span>{e.id}</span>
            <div>
              <i
                style={{
                  width: (total ? (100 * amount) / total : 0) + '%',
                  background: i ? 'var(--b)' : 'var(--a)',
                }}
              />
            </div>
            <b>
              {fmt(amount)} {series ? 'V' : 'mA'}
            </b>
          </div>
        )
      })}
      <p>
        {series
          ? 'Loop · ' + a.branch.map((b) => fmt(b.volts)).join(' + ') + ' = ' + fmt(v) + ' V'
          : 'Total · ' +
            a.branch.map((b) => fmt(b.amps * 1000)).join(' + ') +
            (Math.abs(
              a.branch.reduce((sum, b) => sum + Number(fmt(b.amps * 1000)), 0) -
                Number(fmt(a.amps * 1000)),
            ) > 0.00001
              ? ' ≈ '
              : ' = ') +
            fmt(a.amps * 1000) +
            ' mA'}
      </p>
      <table>
        <thead>
          <tr>
            <th>Part</th>
            <th>Drop</th>
            <th>Current</th>
            <th>Power</th>
          </tr>
        </thead>
        <tbody>
          {a.branch.map((e) => (
            <tr key={e.id}>
              <td>{e.id}</td>
              <td>{fmt(e.volts)} V</td>
              <td>{fmt(e.amps * 1000)} mA</td>
              <td>{fmt(e.watts * 1000)} mW</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
export function Workshop(g: Game) {
  const { id, s, set, retry } = g
  const [resistance, choose] = useState(false)
  const free = id === 7
  const c = s.left,
    a = sample(c, s.v)
  const on = free || s.step > 0
  const controls = (free ? ['Single', 'Series', 'Parallel'] : ['Series', 'Parallel']) as Wiring[]
  const target = s.step === 1 ? 'Series' : 'Parallel'
  const ready = c.kind === target && (s.step !== 3 || Math.abs(a.amps - 0.03) < 1e-10)
  const change = (patch: Partial<Load>) =>
    set({ left: { ...c, ...patch }, ...(patch.kind && { point: 'Terminals' }) })
  const value = reading(c, s.v, s.mode, s.point, s.reverse)
  const unit = s.mode === 'I' ? 'mA' : 'V'
  const options = ['More current', 'Less current', 'No difference']
  return (
    <>
      <Bench retry={retry} title={free ? 'Open bench' : 'Connection bench'}>
        <div className="solo">
          <Circuit
            name="X"
            c={c}
            v={s.v}
            show
            reveal
            probe={on ? (point) => set({ point }) : undefined}
          />
        </div>
        <Breakdown c={c} v={s.v} />
        {free && (
          <>
            <div className="switches graphSelect">
              <button aria-pressed={!resistance} onClick={() => choose(false)}>
                I vs V
              </button>
              <button aria-pressed={resistance} onClick={() => choose(true)}>
                I vs R1
              </button>
            </div>
            {resistance ? (
              <ResistancePlot c={c} v={s.v} />
            ) : (
              <Plot
                lines={[{ name: 'Live', c }, ...(s.pin ? [{ name: 'Pinned', c: s.pin }] : [])]}
                v={s.v}
              />
            )}
            {s.pin && (
              <div className="finding">
                Reference · {describe(s.pin)} at {s.pinV} V drew{' '}
                {fmt(sample(s.pin, s.pinV!).amps * 1000)} mA. The I vs V graph compares both at {s.v}{' '}
                V.
              </div>
            )}
          </>
        )}
      </Bench>
      {!on ? (
        <Panel
          question="Switch to parallel. Will the source deliver more or less current?"
          hint="Keep the same two parts and the same 3 V supply."
        >
          <Choices options={options} value={s.guess} pick={(i) => set({ guess: options[i] })} />
          <Action disabled={!s.guess} click={() => set({ step: 1 })}>
            Test connections
          </Action>
        </Panel>
      ) : !free && s.step === 4 ? (
        <Quiz
          g={g}
          question="Two identical paths draw 30 mA in total. How much in each?"
          options={['30 mA', '15 mA', '60 mA']}
          correct={1}
          why="15 + 15 = 30 mA. Charge does not collect at the junction."
        />
      ) : (
        <Panel
          title={free ? 'Controls' : 'Experiment'}
          question={
            free
              ? 'Configure the circuit'
              : s.step === 1
                ? 'Record the series load.'
                : s.step === 2
                  ? 'Now connect in parallel.'
                  : 'Make 30 mA with two equal branches.'
          }
        >
          {!free && (
            <p>
              {s.step === 1
                ? 'Follow the loop. The two drops add up to the source voltage.'
                : s.step === 2
                  ? 'Compare the new total against 10 mA. Check how the two paths divide it.'
                  : 'You predicted “' +
                    s.guess +
                    '”. The total rose from 10 to 45 mA. Currents balance at a junction (KCL), voltage changes balance around a loop (KVL).'}
            </p>
          )}
          <div className="switches">
            {controls.map((kind) => (
              <button key={kind} aria-pressed={c.kind === kind} onClick={() => change({ kind })}>
                {kind}
              </button>
            ))}
          </div>
          {free && (
            <Slider
              label="Supply"
              value={s.v}
              min={0}
              max={5}
              step={0.1}
              unit="V"
              change={(v) => set({ v })}
            />
          )}
          {(free || s.step === 3) && (
            <Slider
              label="R1"
              value={c.r}
              min={10}
              max={free ? 1000 : 300}
              step={5}
              unit="Ω"
              change={(r) => change({ r })}
            />
          )}
          {free && c.kind !== 'Single' && (
            <Slider
              label="R2"
              value={c.s}
              min={10}
              max={1000}
              step={5}
              unit="Ω"
              change={(s) => change({ s })}
            />
          )}
          <Meter g={g} points={['Terminals', ...a.branch.map((e) => e.id)]}>
            <output className="lcd" aria-live="polite">
              {fmt(value)} {unit}
            </output>
            <button
              className="secondary"
              aria-pressed={s.reverse}
              onClick={() => set({ reverse: !s.reverse })}
            >
              Reverse leads
            </button>
          </Meter>
          {free ? (
            <>
              <Action
                measure
                click={() =>
                  set({
                    rows: [
                      ...s.rows,
                      {
                        ...snapshot(c, s.v, s.point),
                        value,
                        unit,
                        detail: describe(c) + (s.reverse ? ' · reversed' : ''),
                      },
                    ],
                  })
                }
              >
                Save reading
              </Action>
              <div className="switches">
                <button onClick={() => set({ pin: c, pinV: s.v })}>Pin reference</button>
                {s.pin && (
                  <button onClick={() => set({ pin: undefined, pinV: undefined })}>Unpin</button>
                )}
              </div>
              <p className="small" role="status">
                {s.rows.length} reading{s.rows.length === 1 ? '' : 's'} saved in Evidence
              </p>
            </>
          ) : (
            <Action
              disabled={!ready}
              click={() =>
                set({ step: s.step + 1, rows: [...s.rows, snapshot(c, s.v, 'Terminals')] })
              }
            >
              Record {target.toLowerCase()} load
            </Action>
          )}
        </Panel>
      )}
    </>
  )
}
