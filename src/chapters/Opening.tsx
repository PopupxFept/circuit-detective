import { Bench, Circuit, Plot } from '../components/Bench'
import { Panel, Action, Choices, Quiz, Slider } from '../components/Kit'
import { snapshot, type Game } from '../game/session'
export function Opening(g: Game) {
  const { s, set, id, retry } = g
  const reveal = id === 1,
    active = reveal && s.step > 0
  const choices = reveal
    ? ['It doubles', 'It stays the same', 'It halves', 'I’m not sure']
    : ['Circuit A', 'Circuit B', 'Both draw the same', 'I’m not sure']
  const matched = s.v === 4 && s.left.r === 200
  const rows = () =>
    [snapshot(s.left, s.v, 'Circuit A'), snapshot(s.right, s.v, 'Circuit B')].map((row) =>
      reveal ? row : { ...row, detail: 'Ammeter · sealed load' },
    )
  let card = (
    <Panel
      question={
        reveal
          ? 'If voltage doubles at fixed resistance, what happens to current?'
          : 'Which circuit draws more current?'
      }
      hint="Make a prediction first. You can’t lose points for guessing."
    >
      <Choices options={choices} value={s.guess} pick={(i) => set({ guess: choices[i] })} />
      <Action
        measure
        click={() =>
          s.guess
            ? set({ step: 1, note: '', rows: rows() })
            : set({ note: 'Choose a prediction, or select “I’m not sure”.' })
        }
      >
        {reveal ? 'Start experiment' : 'Measure current'}
      </Action>
      {s.note && <p role="status">{s.note}</p>}
    </Panel>
  )
  if (!reveal && s.step === 1)
    card = (
      <Panel title="Observation" question="Ten times the current.">
        <p>
          You predicted <b>{s.guess}</b>.
        </p>
        <p>
          A draws 25 mA while B draws just 2.5 mA. Their supplies are identical. The voltage alone
          cannot explain the difference.
        </p>
        <Action click={() => set({ step: 2 })}>Test your insight</Action>
      </Panel>
    )
  if (!reveal && s.step === 2)
    card = (
      <Quiz
        g={g}
        question="A third box also reads 2.5 V. Can you predict its current?"
        options={['Yes, it draws 25 mA', 'No, I need more evidence', 'Yes, it draws 2.5 mA']}
        correct={1}
        why="Right. Let’s open the boxes and change what’s inside."
      />
    )
  if (active) {
    const task = [
      '',
      'Double the voltage to 5 V.',
      'Double A’s resistance to 200 Ω.',
      'Get 20 mA in A at 4 V.',
      'Evidence collected',
    ][s.step]
    const ready = [false, s.v === 5, s.left.r === 200, matched, true][s.step]
    card =
      s.step === 4 ? (
        <Quiz
          g={g}
          question="At 20 mA, which supply delivers more power?"
          options={['2 V', '4 V', 'Both the same']}
          correct={1}
          why="4 V × 20 mA = 80 mW, twice as much as at 2 V."
        />
      ) : (
        <Panel title="Experiment" question={task}>
          <p>
            {s.step === 1
              ? 'Your prediction: ' + s.guess
              : s.step === 2
                ? 'A doubled from 25 to 50 mA. Compare with your prediction: ' + s.guess + '.'
                : 'Back to 25 mA! Voltage equals current times resistance (V = IR). Power is P = VI.'}
          </p>
          {s.step !== 2 && (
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
          {s.step >= 2 && (
            <Slider
              label="Resistance A"
              value={s.left.r}
              min={50}
              max={1000}
              step={10}
              unit="Ω"
              change={(r) => set({ left: { ...s.left, r } })}
            />
          )}
          {s.step === 3 && (
            <Slider
              label="Resistance B"
              value={s.right.r}
              min={50}
              max={1000}
              step={10}
              unit="Ω"
              change={(r) => set({ right: { ...s.right, r } })}
            />
          )}
          <Action
            disabled={!ready}
            click={() => set({ step: s.step + 1, rows: [...s.rows, ...rows()] })}
          >
            Record readings
          </Action>
        </Panel>
      )
  }
  return (
    <>
      <Bench retry={retry}>
        <div className="pair">
          <Circuit name="A" c={s.left} v={s.v} show={!!s.step} reveal={reveal} />
          <Circuit name="B" c={s.right} v={s.v} show={!!s.step} reveal={reveal} />
        </div>
        {active && (
          <Plot
            v={s.v}
            lines={[
              { name: 'A', c: s.left },
              { name: 'B', c: s.right },
            ]}
          />
        )}
      </Bench>
      {card}
    </>
  )
}
