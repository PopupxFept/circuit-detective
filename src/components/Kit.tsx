import { ArrowRight, Check, Lightbulb, ScanLine, Target, Minus, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { type Game } from '../game/session'
export function Panel({
  title = 'Your prediction',
  question,
  children,
  hint,
}: {
  title?: string
  question: string
  children: ReactNode
  hint?: string
}) {
  return (
    <aside className="panel">
      <div className="eyebrow">
        <Target size={18} />
        {title}
      </div>
      <h2>{question}</h2>
      {children}
      {hint && (
        <div className="hint">
          <Lightbulb size={18} />
          {hint}
        </div>
      )}
    </aside>
  )
}
export function Choices({
  options,
  pick,
  value,
  multi = false,
}: {
  options: string[]
  pick: (i: number) => void
  value: string | number[]
  multi?: boolean
}) {
  return (
    <div className="choices">
      {options.map((name, i) => {
        const selected = typeof value === 'string' ? value === name : value.includes(i)
        return (
          <button
            key={name}
            className={'choice ' + (multi ? 'multi' : '')}
            aria-pressed={selected}
            onClick={() => pick(i)}
          >
            <span className="radio">{selected && multi && <Check size={14} />}</span>
            {name}
          </button>
        )
      })}
    </div>
  )
}
export function Action({
  children,
  click,
  disabled = false,
  measure = false,
}: {
  children: ReactNode
  click: () => void
  disabled?: boolean
  measure?: boolean
}) {
  return (
    <button className="primary" onClick={click} disabled={disabled}>
      {measure ? <ScanLine size={19} /> : null}
      {children}
      {!measure && <ArrowRight size={18} />}
    </button>
  )
}
export function Quiz({
  g,
  question,
  options,
  correct,
  why,
  action = 'Next case',
  advance,
}: {
  g: Game
  question: string
  options: string[]
  correct: number
  why: string
  action?: string
  advance?: () => void
}) {
  const { s, set, next } = g
  const ok = s.answer === options[correct]
  return (
    <Panel title="Apply your findings" question={question}>
      <Choices options={options} value={s.answer} pick={(i) => set({ answer: options[i] })} />
      <p role="status">{ok ? why : s.answer ? 'Try again. Look back at the measured values.' : ''}</p>
      <Action click={advance ?? next} disabled={!ok}>
        {action}
      </Action>
    </Panel>
  )
}
export function Slider({
  label,
  value,
  max,
  min,
  step,
  unit,
  change,
}: {
  label: string
  value: number
  max: number
  min: number
  step: number
  unit: string
  change: (x: number) => void
}) {
  return (
    <div className="slider">
      {label}
      <output>
        {value} {unit}
      </output>
      <div className="adjust">
        <button
          aria-label={'Decrease ' + label}
          disabled={value <= min}
          onClick={() => change(Math.max(min, Number((value - step).toFixed(5))))}
        >
          <Minus size={16} />
        </button>
        <input
          aria-label={label}
          aria-valuetext={value + ' ' + unit}
          type="range"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => change(+e.target.value)}
        />
        <button
          aria-label={'Increase ' + label}
          disabled={value >= max}
          onClick={() => change(Math.min(max, Number((value + step).toFixed(5))))}
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  )
}
