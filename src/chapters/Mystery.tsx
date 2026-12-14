import { RangePlot } from '../components/Charts'
import { useRef, type ReactNode } from 'react'
import { BadgeCheck, Coins, ScanLine } from 'lucide-react'
import { Bench, Circuit, Plot } from '../components/Bench'
import { Action, Panel, Choices, Quiz, Slider } from '../components/Kit'
import { type Game, display } from '../game/session'
import { fmt, sample } from '../simulation/dc'
import {
  describe,
  groups,
  remaining,
  instrument,
  measure,
  verdict,
  fits,
  infer,
  prediction,
  survivors,
} from '../game/evidence'

export function Meter({
  g,
  points = ['Terminals'],
  children,
}: {
  g: Game
  points?: string[]
  children?: ReactNode
}) {
  const { s, set } = g
  return (
    <div className="meter">
      <div className="meterHead">
        <ScanLine size={17} />
        Multimeter
      </div>
      <div className="switches">
        {['I', 'V'].map((m) => (
          <button key={m} aria-pressed={s.mode === m} onClick={() => set({ mode: m, note: '' })}>
            {m === 'I' ? 'mA · Current' : 'V · Voltage'}
          </button>
        ))}
      </div>
      <label className="select">
        Probe
        <select
          aria-label="Probe"
          value={s.point}
          onChange={(e) => set({ point: e.target.value, note: '' })}
        >
          {points.map((x) => (
            <option key={x} value={x}>
              {x === 'Terminals' ? 'Terminals' : x}
            </option>
          ))}
        </select>
      </label>
      <small>
        {s.mode === 'I'
          ? 'In series with ' + (s.point === 'Terminals' ? 'the supply lead' : s.point) + '.'
          : 'Across ' +
            (s.point === 'Terminals' ? 'the + and − terminals' : s.point + ' from left to right') +
            '.'}
      </small>
      {children}
    </div>
  )
}

function Evidence({ g, review }: { g: Game; review: boolean }) {
  const { s, set, id } = g
  const row = s.rows[s.cite]
  if (!s.rows.length) return null
  return (
    <section className="records">
      <h3>Evidence board</h3>
      <p>Choose a reading to compare with the candidates.</p>
      <div className="rowList">
        {s.rows.map((r, i) => (
          <button key={i} aria-pressed={i === s.cite} onClick={() => set({ cite: i, note: '' })}>
            <span>
              #{i + 1} · {r.v} V · {r.probe}
            </span>
            <strong>{display(r)}</strong>
            {!!r.cost && <small>−{r.cost} cr</small>}
          </button>
        ))}
      </div>
      {row && (
        <>
          <p className="mono">
            {row.detail} {infer(row) && ' · V/I ≈ ' + infer(row)}
          </p>
          {row.bound > 0 && <RangePlot row={row} group={groups[id]} />}
          <table>
            <caption>Predictions for #{s.cite + 1}</caption>
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Expected</th>
                {review && <th>Evidence</th>}
              </tr>
            </thead>
            <tbody>
              {groups[id].map((c, i) => {
                const k = s.rows.findIndex((r) => !fits(c, r))
                return (
                  <tr key={i}>
                    <td>{describe(c)}</td>
                    <td>
                      {fmt(prediction(c, row))} {row.unit}
                    </td>
                    {review && <td>{k < 0 ? 'Fits all' : 'Out by #' + (k + 1)}</td>}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </>
      )}
    </section>
  )
}
function InstrumentPanel({ g }: { g: Game }) {
  const { id, s, set } = g
  const internal = id === 5 && s.step === 3
  const paid = id === 4 || id === 6
  const { cost, bound } = instrument(id, s)
  const credits = remaining(s)
  const candidates = groups[id].map(describe)
  const lock = useRef({ until: 0, setup: '' })
  return (
    <Panel
      title={internal ? 'Internal access' : 'Investigation'}
      question={
        internal
          ? 'Which design still fits?'
          : id === 5
            ? 'Try two different voltages.'
            : 'Test your prediction.'
      }
    >
      <p className="prior">
        You predicted <b>{s.guess}</b>
      </p>
      {paid && (
        <div className="budget">
          <Coins size={17} />
          {credits} / 4 credits left
        </div>
      )}
      {id === 5 && (
        <Slider
          label="Supply"
          value={s.v}
          min={0}
          max={5}
          step={0.5}
          unit="V"
          change={(v) => set({ v, note: '' })}
        />
      )}
      {id === 4 && (
        <div className="switches">
          {[1, 2.5].map((v) => (
            <button key={v} aria-pressed={s.v === v} onClick={() => set({ v, note: '' })}>
              {v} V
            </button>
          ))}
        </div>
      )}
      {internal && (
        <p className="small">
          R1 is the only part, the first in series, or the upper branch. A voltage test and a current
          test can tell different stories.
        </p>
      )}
      <Meter g={g} points={internal ? ['Terminals', 'R1'] : ['Terminals']}>
        {paid && s.mode === 'I' && (
          <>
            <div className="switches">
              {[false, true].map((f) => (
                <button
                  key={String(f)}
                  aria-pressed={s.fine === f}
                  onClick={() => set({ fine: f, note: '' })}
                >
                  {f ? 'Precision · 3' : 'Quick · 1'}
                </button>
              ))}
            </div>
            <small>Noise + rounding ≤ {fmt(bound)} mA. Keep candidates inside that range.</small>
          </>
        )}
      </Meter>
      {!paid || credits > 0 ? (
        <Action
          measure
          disabled={cost > credits}
          click={() => {
            const setup = [s.v, s.mode, s.point, s.fine].join('/')
            if (setup === lock.current.setup && performance.now() < lock.current.until) return
            lock.current = { setup, until: performance.now() + 300 }
            set(measure(id, s))
          }}
        >
          Measure{paid ? ' · ' + cost + ' cr' : ''}
        </Action>
      ) : (
        <p>Budget spent. Use the readings you have or retry.</p>
      )}
      {paid && cost > credits && credits > 0 && <p>Switch to Quick for your last credit.</p>}
      {s.rows.length > 0 && (
        <>
          <div className="latest" role="status">
            #{s.rows.length} · {s.rows.at(-1)!.probe} · {display(s.rows.at(-1)!)}
          </div>
          <h3>Keep every candidate that fits</h3>
          <p className="small">Use all readings. Select a row on the evidence board to cite it.</p>
          <Choices
            multi
            options={candidates}
            value={s.marked}
            pick={(i) =>
              set({
                note: '',
                marked: s.marked.includes(i) ? s.marked.filter((k) => k !== i) : [...s.marked, i],
              })
            }
          />
          <Action disabled={!s.marked.length} click={() => set(verdict(id, s))}>
            Check against #{s.cite + 1}
          </Action>
        </>
      )}
      {s.note && <p role="status">{s.note}</p>}
      {paid && !credits && (
        <button
          className="secondary"
          onClick={() => set({ rows: [], marked: [], cite: -1, note: '', fine: false })}
        >
          Retry with 4 credits
        </button>
      )}
    </Panel>
  )
}
function Transfer({ g }: { g: Game }) {
  const { s, id, set } = g
  if (id === 2)
    return (
      <Quiz
        g={g}
        question="Add a single 200 Ω part. Which designs fit 10 mA at 2 V?"
        options={['Only the single part', 'Only the series pair', 'Both designs']}
        correct={2}
        why="V/I gives the total resistance, not the number of parts."
      />
    )
  if (id === 4)
    return (
      <Quiz
        g={g}
        question="Which meter always separates 100 and 105 Ω at 1 V?"
        options={['Quick · ±0.8 mA', 'Precision · ±0.2 mA', 'Either meter']}
        correct={1}
        why="The readings differ by 0.476 mA. Two ±0.2 mA ranges cannot overlap."
      />
    )
  if (id === 5 && s.step === 2)
    return (
      <Quiz
        g={g}
        question="Why did all three survive?"
        options={[
          'The meter is too coarse',
          'Every design has the same V/I at nonzero voltage',
          'I need a higher voltage',
        ]}
        correct={1}
        why="Each looks like 100 Ω at the terminals. Going from readings back to a cause is an inverse problem. Here, more than one cause fits. Try a different measurement."
        action="Enable R1 probes"
        advance={() =>
          set({ step: 3, point: 'R1', v: 2.5, mode: 'V', answer: '', marked: [], note: '' })
        }
      />
    )
  if (id === 5)
    return (
      <Quiz
        g={g}
        question="At 2.5 V, what would 12.5 mA through R1 identify?"
        options={['The single part', 'The series pair', 'The parallel pair']}
        correct={2}
        why="Only the parallel design splits the 25 mA into equal branches."
      />
    )
  const many = survivors(id, s.rows).length > 1
  return (
    <Quiz
      g={g}
      question={
        many
          ? 'What would distinguish the three remaining loads?'
          : 'What can you safely claim from this reading?'
      }
      options={
        many
          ? [
              'Repeat at the terminals',
              'Read voltage and current on R1',
              'Use a finer terminal meter',
            ]
          : [
              '150 Ω is the only listed match',
              'There must be exactly one part',
              'The circuit must be parallel',
            ]
      }
      correct={many ? 1 : 0}
      why={
        many
          ? 'The internal pair would be 3 V / 25 mA, 1.5 V / 25 mA or 3 V / 12.5 mA. The external reading cannot choose between them.'
          : 'Only 150 Ω fits this list. Other, unlisted circuits could have the same resistance.'
      }
      action="Finish investigation"
      advance={() => set({ step: 3 })}
    />
  )
}
export function Mystery(g: Game) {
  const { id, s, set, retry, next } = g
  const group = groups[id],
    c = group[s.target],
    options = group.map(describe)
  const on = s.step === 1 || (id === 5 && s.step === 3)
  const review = s.step > 1 && !on
  const row = s.rows.at(-1)
  const count = survivors(id, s.rows).length
  const reveal = review && count === 1 && id !== 6
  const outcome =
    id === 5 && s.step === 2
      ? 'All three terminal curves coincide.'
      : id === 6 && count > 1
        ? '120 Ω fits. The wiring is unresolved.'
        : count === 1
          ? 'One listed match remains.'
          : count + ' listed matches remain.'
  if (id === 6 && s.step === 3)
    return (
      <>
        <Bench retry={retry} title="Investigation report">
          <div className="closure">
            <BadgeCheck size={42} />
            <h2>{outcome}</h2>
            <p>
              You started with {s.guess}. Your evidence supports{' '}
              {count === 1 ? '150 Ω among the given candidates' : 'three different 120 Ω designs'}. In
              science, knowing what the evidence cannot tell you is part of solving the case.
            </p>
          </div>
          <Evidence g={g} review />
        </Bench>
        <Panel title="Case closed" question="What else could look the same?">
          <p>Build two different networks in the sandbox and compare their current curves.</p>
          <Action click={next}>Open sandbox</Action>
          <button className="secondary replay" onClick={retry}>
            Try the alternative case
          </button>
        </Panel>
      </>
    )
  return (
    <>
      <Bench retry={retry} title={id === 5 ? 'Identification bench' : 'Circuit bench'}>
        <div className="solo">
          <Circuit
            c={c}
            name="X"
            v={s.v}
            show={reveal}
            reveal={reveal}
            readout={
              reveal ? undefined : (
                <>
                  <span>{row ? 'Last · ' + row.probe + ' at ' + row.v + ' V' : 'Meter'}</span>
                  <b>{row ? fmt(row.value) + ' ' + row.unit : '— —'}</b>
                </>
              )
            }
          />
        </div>
        {review && (
          <div className="finding" role="status">
            <strong>{outcome}</strong>
            <p>
              Prediction · {s.guess}.{' '}
              {id === 2
                ? '2 V divided by 0.010 A gives 200 Ω. A voltage reading alone fits all three.'
                : id === 4
                  ? count > 1
                    ? 'Both loads fit every reading. The box stays sealed. Try a precision reading on a new run to see how a narrower error range changes the evidence.'
                    : 'Only one candidate fits every error range. The opened box shows the ideal current. Your recorded meter readings include noise and rounding.'
                  : id === 5 && s.step === 2
                    ? '50 + 50 = 100. The two 200 Ω branches also give 100 Ω. At every supply V the current is V/100 A.'
                    : id === 5
                      ? 'The new probe is across or in series with one specific part. It gives evidence the terminals cannot provide.'
                      : 'A precise claim must leave room for every supported design.'}
            </p>
          </div>
        )}
        {id === 5 && s.rows.some((r) => r.unit === 'mA') && (
          <>
            <p className="explain">
              Model predictions at the terminals · R1 readings are separate. Toggle each line to
              inspect overlaps.
            </p>
            <Plot
              v={s.v}
              lines={group.map((c, i) => ({ name: ['Single', 'Series', 'Parallel'][i], c }))}
            />
          </>
        )}
        <Evidence g={g} review={review} />
        {reveal && (
          <p className="explain">
            Revealed · {describe(c)} · {fmt(sample(c, s.v).req)} Ω equivalent
          </p>
        )}
      </Bench>
      {s.step === 0 ? (
        <Panel
          question={
            id === 5 ? 'Which test could expose the hidden design?' : 'What’s inside the box?'
          }
          hint={
            id === 5
              ? 'Candidates: one 100 Ω part, two 50 Ω parts in series, or two 200 Ω parts in parallel.'
              : 'Choose a starting theory. You can change your conclusion after measuring.'
          }
        >
          <Choices
            options={
              id === 5
                ? ['Increase the voltage', 'Decrease the voltage', 'Neither test can tell']
                : options
            }
            value={s.guess}
            pick={(i) =>
              set({
                guess: (id === 5
                  ? ['Increase the voltage', 'Decrease the voltage', 'Neither test can tell']
                  : options)[i],
              })
            }
          />
          <Action click={() => set({ step: 1 })} disabled={!s.guess}>
            Plan measurement
          </Action>
        </Panel>
      ) : on ? (
        <InstrumentPanel g={g} />
      ) : (
        <Transfer g={g} />
      )}
    </>
  )
}
