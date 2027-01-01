import { useEffect, useReducer, useRef, useState } from 'react'
import {
  ArrowLeft, ChevronDown, CodeXml, Keyboard, ListChecks, Moon, Pause, Play, RotateCcw,
  TriangleAlert, Volume2, VolumeX,
} from 'lucide-react'
import { Modal, Term } from '../components/Glossary'
import { chapters, twoDigits } from '../data/chapters'
import { computers } from '../data/emulationInfo'
import { Dsky } from '../computers/Dsky'
import { Alarms, Landing } from '../computers/Lessons'
import { descent, display, overflow, startLesson, type Action } from '../computers/descent'
import { commands, labels, sequence } from '../computers/panel'
import { useComputer, useSound } from '../computers/useComputer'
import '../computers/computers.css'

type StationProps = { chapter: number; item?: string; craft?: string | null; scenario: string }
const modes = [
  ['live', 'Cheat sheet', ListChecks], ['alarms', 'Program alarms', TriangleAlert], ['landing', 'Lunar landing', Moon],
] as const

function CraftIcon({ lm }: { lm: boolean }) {
  return <svg width="48" height="42" viewBox="0 0 56 48" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {lm ? <>
      <path d="M22 6h12l5 8v9H17v-9zM22 6V3h8v3m-14 8h-4v8h5m23-9h4v8h-5M20 15l6-5v7zm16 0-6-5v7zM25 23v-4h6v4M15 25h26v9H15zM21 25v9m14-9v9m-18-6L7 43m32-15 10 15M9 40l12-6m26 6-12-6M3 44h8m34 0h8M26 34l-2 6h8l-2-6M28 34v10m-3 0h6M16 14l-2-7m-2 0h4m19 0 6-4m-1-2q0 5 5 5" />
    </> : <g transform="rotate(39 28 24)">
      <path d="M25 3h6v4l10 14H15L25 7zM25 7h6m-4 5h3l2 5h-5zM15 23h26v15H15zM21 23v15m13-15v15m-10-12h6v8h-6zM24 38l-3 7h14l-3-7M15 27h-4m4 8h-4m30-8h4m-4 8h4M12 25v4m32-4v4" />
    </g>}
  </svg>
}

function Shortcuts({ close }: { close: () => void }) {
  return <Modal title="DSKY controls" close={close}>
    <p className="mb-4 text-muted">Click the panel or type a command. For example, press V, 3, 5 and Enter for a lamp test.</p>
    <dl className="shortcut-list">
      {[
        ['V / N', 'Choose an action (VERB) or its data (NOUN).'], ['0–9 / + / −', 'Enter numbers and signs.'],
        ['Enter / E', 'Submit the entry.'], ['C / Backspace', 'Clear the current data register during a load.'],
        ['P', 'Proceed when prompted. Hold for a sustained press.'], ['K', 'Release the display to a waiting program.'],
        ['R', 'Reset warning lights after an error. Restart below the panel starts a new session.'],
      ].map(([key, text]) => <div key={key}><dt>{key}</dt><dd>{text}</dd></div>)}
    </dl>
    <p className="mt-4 text-muted">PROG shows the program number. The three rows below VERB and NOUN are number displays called registers R1, R2 and R3. Their units depend on the noun.</p>
  </Modal>
}

function CheatSheet({ computer, lm, chapter, enable }: {
  computer: ReturnType<typeof useComputer>; lm: boolean; chapter: number; enable: () => void
}) {
  const [selected, select] = useState(chapter === 2 ? 2 : 0)
  const { panel, run, paused, send } = computer
  return <section className="lesson">
    <h2>Talk to the DSKY</h2>
    <p>Use the <Term id="DSKY">display and keyboard</Term> to enter a <Term id="verb">verb</Term> (an action) and a <Term id="noun">noun</Term> (the data). Try a sequence below or press the keys yourself.</p>
    <div className="commands">
      {commands.map(({ title, code, keys, hint }, index) => {
        const open = selected === index
        const steps = run?.keys ?? sequence(keys, panel)
        return <div key={code} className={open ? 'command open' : 'command'}>
          <button aria-expanded={open} className="command-title" onClick={() => select(open ? -1 : index)} disabled={!!run}>
            <span>{code}</span>{title}<ChevronDown size={18} />
          </button>
          {open && <div className="command-body">
            <p>{hint}</p>
            <div className="key-steps" aria-label="Sequence keys">
              {[...steps].map((key, i) => <kbd key={i} data-step={run && (run.step === i ? 'current' : run.step > i ? 'past' : '')}>{labels[key] ?? key}</kbd>)}
            </div>
            {steps.includes('V34E') && <p className="fine">V34 stops the previous monitor first.</p>}
            <button className="btn primary" disabled={!panel || paused || !!run || panel.testing} onClick={() => {
              enable()
              send(steps)
              document.querySelector('.console')?.scrollIntoView({ block: 'nearest' })
            }}><Play fill="currentColor" />{paused ? 'Paused' : panel?.testing ? 'Testing lamps…' : run ? 'Sending keys…' : 'Run sequence'}</button>
          </div>}
        </div>
      })}
    </div>
    <a className="source-link" href={`#/code/${lm ? 'lm-pinball' : 'pinball'}?chapter=${chapter}`}><CodeXml /> See the keyboard code</a>
  </section>
}

export default function Computers({ item, chapter, craft, scenario }: StationProps) {
  const mode = ['1201', '1202', 'alarm', 'alarms'].includes(scenario) ? 'alarms'
    : ['landing', 'descent', 'p63', 'p64', 'p66'].includes(scenario) ? 'landing' : 'live'
  const guided = mode !== 'live'
  const lm = guided || (craft ? craft === 'lm' || craft === 'eagle' : item === 'eagle' || item === 'lm')
  const { program, ship } = lm ? computers.eagle : computers.columbia
  const [showKeys, setShowKeys] = useState(false)
  const { play, muted, toggle } = useSound()
  const computer = useComputer(guided ? null : program, () => play('click'))
  const { failed, reset, paused, togglePause, input, run } = computer
  const [lesson, dispatch] = useReducer(descent, scenario, startLesson)
  const panel = guided ? display(lesson) : computer.panel
  const alarm = !!(panel && !panel.testing && (panel.error || panel.lit.includes('PROG')))
  const wasAlarm = useRef(false)
  useEffect(() => {
    if (!guided && alarm && !wasAlarm.current) play('alarm')
    wasAlarm.current = alarm
  }, [alarm, guided, play])

  function act(action: Action) {
    play(action.type === 'trigger' ? 'alarm' : 'click')
    dispatch(action)
    if (matchMedia('(max-width: 840px)').matches) document.querySelector('.console')?.scrollIntoView({ block: 'start' })
  }
  function link(isLM: boolean, lesson = 'live') {
    return `#/computers?craft=${isLM ? 'lm' : 'cm'}&chapter=${chapter}` + (lesson === 'live' ? '' : '&scenario=' + lesson)
  }
  const status = guided ? 'Guided simulation' : failed ? 'Load failed' : !panel ? 'Starting…' : paused ? 'Emulation paused' : 'Live emulation'
  return <section className="wrap computers">
    <div className="lab-heading">
      <div>
        <a className="back" href={`#/journey/${chapter}`}><ArrowLeft size={16} /> Chapter {twoDigits(chapter)} · {chapters[chapter - 1].short}</a>
        <h1>Guidance computers</h1>
      </div>
      <nav className="craft" aria-label="Spacecraft">
        {Object.values(computers).map(option => {
          const isLM = option === computers.eagle
          return <a key={option.ship} href={link(isLM)} aria-current={ship === option.ship ? 'page' : undefined}>
            <CraftIcon lm={isLM} /><span>{option.ship}<small>{isLM ? 'Lunar module' : 'Command module'}</small></span>
          </a>
        })}
      </nav>
    </div>
    <div className="lab-layout">
      <div className="console">
        <div className="blueprint console-stage">
          <div className="engine-line">
            <span className={guided || failed || paused ? 'mode guided' : 'mode'} role="status">{status}</span>
            <span>{guided ? 'LM · Eagle' : program + '.bin'}</span>
          </div>
          <Dsky panel={panel} input={input} disabled={!panel || paused || guided || !!run} pressed={run?.pressed} />
          <div className="console-tools">
            <button onClick={toggle}>{muted ? <VolumeX /> : <Volume2 />}{muted ? 'Unmute' : 'Mute'}</button>
            {guided ? <a href={link(true)}><Keyboard /> Live keyboard</a> : <>
              <button onClick={() => setShowKeys(true)}><Keyboard /> Shortcuts</button>
              <button disabled={!panel} onClick={() => togglePause(!paused)}>{paused ? <Play /> : <Pause />}{paused ? 'Resume' : 'Pause'}</button>
              <button onClick={reset} disabled={!panel && !failed}><RotateCcw />{failed ? 'Retry' : 'Restart'}</button>
            </>}
          </div>
        </div>
        <div className="console-note" role="status">
          {guided ? <><strong>{overflow(lesson.load) ? 'Simulated overload.' : 'Guided display.'}</strong> The lesson uses real mission times and example readings. The keypad is locked and no flight software is running.</>
            : failed ? 'The flight computer couldn’t start. Select Retry to reload its local files.'
            : panel?.testing ? 'Lamp test in progress. Flashing is normal. ALT and VEL are used only on Eagle.'
            : panel?.error ? 'OPR ERR means the computer rejected an entry. Press RSET, then enter a new command.'
            : panel?.keyRel ? 'KEY REL means a waiting program wants the display. Press KEY REL to return it.'
            : <><strong>Real flight software.</strong> The yaAGC <Term id="emulator"/> runs {ship}’s 1969 code from a reconstructed <Term id="ropeImage">rope image</Term>. Spacecraft switches use defaults. No sensors or radar are connected.</>}
        </div>
      </div>
      <div className="manual">
        <nav className="lab-tabs" aria-label="Computer activities">
          {modes.map(([id, name, Icon]) => <a href={link(id !== 'live' || lm, id)} key={id}
            aria-current={mode === id ? 'page' : undefined}><Icon />{name}</a>)}
        </nav>
        {mode === 'live' ? <CheatSheet computer={computer} chapter={chapter} lm={lm} enable={() => play('enable')} />
          : mode === 'landing' ? <Landing state={lesson} dispatch={act} chapter={chapter} />
          : <Alarms state={lesson} dispatch={act} chapter={chapter} />}
        {!guided && <p className="session-info">Startup sends RSET, selects idle program 00 and starts the clock display (V16 N36). Switching craft or activities starts a fresh session. Both historical lessons simulate Eagle. Key clicks and alert sounds are effects created for this app.</p>}
      </div>
    </div>
    {showKeys && <Shortcuts close={() => setShowKeys(false)} />}
  </section>
}
