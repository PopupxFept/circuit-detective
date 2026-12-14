import { createRoot } from 'react-dom/client'
import { useState, useEffect, useRef, type ReactNode } from 'react'
import {
  ScanSearch,
  FlaskConical,
  NotebookTabs,
  Box,
  CircleHelp,
  Settings2,
  FolderOpen,
  ChevronDown,
  X,
  Check,
  Clock3,
  ChevronRight,
} from 'lucide-react'
import { cases, display, fresh, key, newSave, restore, type Session } from './game/session'
import { Opening } from './chapters/Opening'
import { Mystery } from './chapters/Mystery'
import { Workshop } from './chapters/Workshop'
import { PlayClock } from './game/playtest'
import { PlaytestReport } from './components/Playtest'
import './style.css'
import './lab.css'
import './tweaks.css'

function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal">
        <div className="bar">
          <h2>{title}</h2>
          <button aria-label="Close" className="icon" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
function App({
  clock,
  changeMode,
}: {
  clock: PlayClock | null
  changeMode: (next: PlayClock | null) => void
}) {
  const [save, update] = useState(clock ? newSave : restore)
  const [dialog, open] = useState('')
  const [volatile, warn] = useState(false)
  const { id, sessions, done, still } = save
  const s = sessions[id] ?? fresh(id, 19)
  const title = useRef<HTMLHeadingElement>(null)
  const paused = dialog === 'Playtest report'
  useEffect(() => {
    if (!clock) return
    const sync = () => clock.switchTo(document.hidden || paused ? -1 : id)
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      clock.switchTo(-1)
    }
  }, [clock, id, paused])
  const set = (change: Partial<Session>) => {
    const closing = id === 6 && change.step === 3
    if (id === 0 && change.rows?.length) clock?.markReading()
    const completed = closing ? [...new Set([...done, id])] : done
    if (closing) clock?.finish(completed)
    update({
      ...save,
      done: completed,
      sessions: { ...sessions, [id]: { ...s, ...change } },
    })
    if (change.step !== undefined && change.step !== s.step) {
      requestAnimationFrame(() => {
        const panel = document.querySelector<HTMLElement>('.panel h2')
        if (panel) {
          panel.tabIndex = -1
          panel.focus({ preventScroll: true })
          const bounds = panel.getBoundingClientRect()
          if (bounds.top < 0 || bounds.bottom > innerHeight) panel.scrollIntoView({ block: 'center' })
        }
      })
    }
  }
  const rows = Object.entries(sessions).flatMap(([no, state]) =>
    state.rows.map((r, i) => ({ ...r, no, i })),
  )
  const go = (to: number, finish = false) => {
    const next = to >= cases.length ? 0 : to
    update({
      ...save,
      id: next,
      done: finish ? [...new Set([...done, id])] : done,
      sessions: { ...sessions, [next]: sessions[next] ?? fresh(next) },
    })
    open('')
    requestAnimationFrame(() => {
      title.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    })
  }
  const retry = () => open('Restart case')
  const g = { id, s, set, retry, next: () => go(id + 1, true) }
  useEffect(() => {
    if (clock) return
    try {
      localStorage.setItem(key, JSON.stringify(save))
    } catch {
      warn(true)
    }
  }, [save, clock])
  const close = () => open('')
  return (
    <div className={still ? 'still' : ''}>
      <header>
        <div className="wrap top">
          <div className="brand">
            <span>
              <ScanSearch size={27} strokeWidth={2.5} />
            </span>
            <div>
              Circuit Detective<small>Beyond the Voltage</small>
            </div>
          </div>
          <nav>
            <button className={id !== 7 ? 'active' : ''} onClick={() => open('Case files')}>
              <FlaskConical />
              Investigation
            </button>
            <button onClick={() => open('Evidence log')}>
              <NotebookTabs />
              Evidence <b>{rows.length}</b>
            </button>
            <button className={id === 7 ? 'active' : ''} onClick={() => go(7)}>
              <Box />
              Sandbox
            </button>
          </nav>
          <div className="actions">
            <button className="icon" aria-label="Help" onClick={() => open('Field guide')}>
              <CircleHelp />
            </button>
            <button className="icon" aria-label="Settings" onClick={() => open('Settings')}>
              <Settings2 />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {clock && (
          <div className="trial">
            <span>
              {done.includes(6)
                ? 'Playtest ended'
                : id === 7
                  ? 'Playtest paused'
                  : 'Temporary playtest'}
            </span>
            <button className="secondary" onClick={() => open('Playtest report')}>
              {done.includes(6) ? 'View report' : 'Pause & report'}
            </button>
          </div>
        )}
        <div className="over">
          <div className="casecode">{id === 7 ? 'Free lab' : 'Case 0' + id}</div>
          <div className="progress" role="img" aria-label={done.length + ' cases completed'}>
            {cases.slice(0, 7).map((_, i) => (
              <i key={i} className={i === id ? 'now' : done.includes(i) ? 'complete' : ''} />
            ))}
          </div>
          <button className="secondary files" onClick={() => open('Case files')}>
            <FolderOpen size={17} />
            Case files
            <ChevronDown size={15} />
          </button>
        </div>
        <h1 tabIndex={-1} ref={title}>
          {cases[id][0]}
        </h1>
        <p className="intro">{cases[id][1]}</p>
        {volatile && <p role="alert">Storage unavailable. Progress is temporary.</p>}
        <div className={'layout case' + id} key={id}>
          {id <= 1 ? (
            <Opening {...g} />
          ) : id === 3 || id === 7 ? (
            <Workshop {...g} />
          ) : (
            <Mystery {...g} />
          )}
        </div>
        {id !== 0 && (
          <div className="jump">
            {[
              ['Bench', '.bench'],
              ['Controls', '.panel'],
              ...([2, 4, 5, 6].includes(id) && s.rows.length ? [['Readings', '.records']] : []),
            ].map(([text, selector]) => (
              <button key={text} onClick={() => document.querySelector(selector)?.scrollIntoView()}>
                {text}
              </button>
            ))}
          </div>
        )}
        <footer>
          <span>
            <Clock3 size={14} />{' '}
            {clock
              ? 'Local playtest'
              : id === 7
                ? 'Free exploration'
                : ['2', '4', '4', '5', '5', '6', '4'][id] + ' min estimate'}
          </span>
          <button onClick={() => open('Field guide')}>
            Field guide <ChevronRight size={14} />
          </button>
        </footer>
      </main>
      {dialog && (
        <Dialog title={dialog} close={close}>
          {dialog === 'Case files' &&
            cases.map(([name], i) => (
              <button className="entry" key={name} onClick={() => go(i)}>
                <b>{i === 7 ? '∞' : '0' + i}</b>
                {name}
                {done.includes(i) ? <Check aria-label="Completed" /> : <ChevronRight />}
              </button>
            ))}
          {dialog === 'Evidence log' &&
            (!rows.length ? (
              <p>
                Your first measurement will appear here. Choose a prediction, then measure current.
              </p>
            ) : (
              rows
                .slice()
                .reverse()
                .map((r) => (
                  <div className="record" key={r.no + '-' + r.i}>
                    <small>
                      {r.no === '7' ? 'Sandbox' : 'Case 0' + r.no} · #{r.i + 1} · {r.v} V · {r.cost}{' '}
                      credits
                    </small>
                    <strong>
                      {r.probe} · {display(r)}
                    </strong>
                    {r.detail}
                  </div>
                ))
            ))}
          {dialog === 'Field guide' && (
            <>
              <h3>Investigate the boxes</h3>
              <p>
                Choose a prediction, then take a reading. Select the supply or the module to inspect
                it. Your measurements stay in Evidence until you restart the case.
              </p>
              <h3>Read the instruments</h3>
              <p>
                Voltage (V) is measured across two points. Current (mA) is measured in series along a
                path. One thousand milliamps make one amp.
              </p>
              <p>
                Moving marks show conventional current from + to −. Electrons in metal drift the other
                way. These marks do not show real electron speeds.
              </p>
              <p>
                Use Tab to move, Enter or Space to select and arrows to adjust sliders. Esc closes
                this guide.
              </p>
              <small>AI-assisted reference prototype · Student review pending</small>
            </>
          )}
          {dialog === 'Settings' && (
            <>
              <label className="entry">
                <input
                  type="checkbox"
                  checked={still}
                  onChange={() => update({ ...save, still: !still })}
                />
                Pause current animation
              </label>
              {clock ? (
                <button className="primary" onClick={() => open('Playtest report')}>
                  Playtest report
                </button>
              ) : (
                <>
                  <p>Progress is saved in this browser. System reduced motion is always respected.</p>
                  <h3>Timed playtest</h3>
                  <p>
                    Start fresh without changing your progress. Time each case locally and optionally
                    download a CSV. No names or uploads. Reloading ends the test and discards its
                    results.
                  </p>
                  <button className="secondary" onClick={() => changeMode(new PlayClock())}>
                    Start timed playtest
                  </button>
                  <hr />
                  <button className="secondary" onClick={() => open('Clear progress')}>
                    Clear progress
                  </button>
                </>
              )}
            </>
          )}
          {clock && paused && (
            <PlaytestReport clock={clock} done={done} resume={close} exit={() => changeMode(null)} />
          )}
          {dialog === 'Restart case' && (
            <>
              <p>Clear this case’s measurements and try again? Other cases stay intact.</p>
              <button
                className="primary"
                onClick={() => {
                  set({ ...fresh(id), ...(id === 6 && { target: s.target === 3 ? 0 : 3 }) })
                  close()
                }}
              >
                Restart case
              </button>
            </>
          )}
          {dialog === 'Clear progress' && (
            <>
              <p>Erase all case history on this device?</p>
              <button
                className="primary"
                onClick={() => {
                  update({ id: 0, done: [], sessions: {}, still })
                  close()
                }}
              >
                Erase all
              </button>
            </>
          )}
        </Dialog>
      )}
    </div>
  )
}
function Root() {
  const [clock, changeMode] = useState<PlayClock | null>(null)
  return <App key={clock ? 'playtest' : 'normal'} clock={clock} changeMode={changeMode} />
}
createRoot(document.getElementById('root')!).render(<Root />)
