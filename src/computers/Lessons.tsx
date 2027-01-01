import { ArrowRight, CodeXml, RotateCcw, TriangleAlert } from 'lucide-react'
import { Term } from '../components/Glossary'
import { capacity, events, overflow, phases, type Action, type Lesson } from './descent'

type Props = { state: Lesson; dispatch: (action: Action) => void; chapter: number }

export function Landing({ state, dispatch, chapter }: Props) {
  const index = state.phase
  const p = phases[index]
  function step(index: number) { dispatch({ type: 'phase', index }) }

  return <section className="lesson">
    <h2>Landing Eagle</h2>
    <p>Step through three programs from powered descent. The clock marks time since launch. All flight readings are simulated.</p>
    <div className="phases">
      {phases.map(({ prog, name }, n) => <button key={prog} aria-pressed={index === n} onClick={() => step(n)}>
        P{prog}<small>{name}</small>
      </button>)}
    </div>
    <div className="lesson-box">
      <div className="lesson-time">P{p.prog} · {p.name}<time>{p.time}</time></div>
      <dl className="telemetry">
        <div><dt>Altitude</dt><dd>{p.altitude.toLocaleString('en-US')} ft</dd></div>
        <div><dt>Downward velocity</dt><dd>{p.down} ft/s</dd></div>
        <div><dt>Fuel left</dt><dd>{p.fuel}%</dd></div>
      </dl>
      {index === 0 && <p>Eagle is racing sideways in orbit. The engine fires against that motion to slow it down. The top <Term id="register"/> shows total speed in tenths of a foot per second.</p>}
      {index === 1 && <p>Eagle tips upright. Armstrong looks through a marked window, the Landing Point Designator (LPD). The top row gives 90 seconds to shift the target and a 45° mark to sight along. Boulders lie ahead.</p>}
      {index === 2 && <p>Armstrong steers past the rocks by hand and chooses a descent rate. The computer adjusts the <Term id="throttle" /> to hold that rate. The top row now shows sideways speed in tenths of a foot per second.</p>}
      <p className="fine">Read R2 as vertical speed in tenths of a foot per second and R3 as altitude in feet. A minus sign means down.</p>
      <button className="btn primary" onClick={() => step((index + 1) % 3)}>
        {index === 2 ? <><RotateCcw /> Start again</> : <>Continue to P{phases[index + 1].prog} <ArrowRight /></>}
      </button>
    </div>
    <a className="source-link" href={`#/code/${p.code}?chapter=${chapter}`}><CodeXml /> See P{p.prog} in Luminary099</a>
  </section>
}

export function Alarms({ state, dispatch, chapter }: Props) {
  const { load, event, recovered } = state
  const alarm = overflow(load)
  function trigger(index: number) { dispatch({ type: 'trigger', index }) }
  return <section className="lesson">
    <h2>Program alarms</h2>
    <p>Out-of-step signals in Eagle’s <Term id="radar">rendezvous radar</Term> connection stole computer time. Inject a simulated backlog to see the <Term id="Executive" /> run out of space.</p>
    <div className="alarm-actions">
      <button className="btn" onClick={() => trigger(0)}><TriangleAlert /> Trigger 1202</button>
      <button className="btn" onClick={() => trigger(2)}><TriangleAlert /> Trigger 1201</button>
    </div>
    <div className="lesson-box" aria-live="polite">
      <div className="lesson-time">{event === -1 ? 'Descent begins' : `Alarm ${event + 1} of 5 · ${overflow(events[event])}`}
        <time title="Time since launch">{events[event]?.time ?? phases[0].time}</time>
      </div>
      {(['jobs', 'math'] as const).map(type => <div className="meter" key={type}>
        <span>{type === 'jobs' ? 'Job slots' : 'Math workspaces'}</span>
        <span className={load[type] === capacity[type] ? 'full' : ''}>
          {Array.from({ length: capacity[type] }, (_, i) => <i key={i} data-used={i < load[type]} />)}
        </span>
        {load[type]}/{capacity[type]}
      </div>)}
      {alarm && <p><strong>Executive overflow.</strong> {alarm === '1202' ? 'Every job slot is full. A new task has nowhere to go.' : 'A job slot is free, but every scratch area for complex math is taken.'} PROG lights up. Verb 05, Noun 09 shows 0{alarm} in the first <Term id="register"/>. The code is in <Term id="octal"/>.</p>}
      {event < 0 && <p>Follow all five alarms in mission order, or trigger either one above. The times are historical. The workload and display are examples.</p>}
      {recovered && <p><strong>Guidance restored.</strong> A software restart clears the backlog. Protected tasks resume at saved points. Less urgent work can wait or run again later.</p>}
      <div className="flex flex-wrap gap-3">
        {alarm && <button className="btn primary" onClick={() => dispatch({ type: 'recover' })}>See restart <ArrowRight /></button>}
        <button className={alarm ? 'btn' : 'btn primary'} onClick={() => trigger((event + 1) % events.length)}>
          {event === -1 ? 'Replay five alarms' : event === 4 ? 'Replay from start' : 'Next alarm'} <ArrowRight />
        </button>
      </div>
    </div>
    <h3>Why Houston called “GO”</h3>
    <p>The Executive ran urgent jobs first. Restart protection brought steering and engine control back after each overload. Jack Garman recognized the codes and advised Steve Bales. With guidance recovering between alarms and Eagle on course, Bales recommended continuing.</p>
    <a className="source-link" href={`#/code/executive?chapter=${chapter}${event>=0 ? '&line='+(overflow(events[event])==='1201'?147:208) : ''}`}><CodeXml /> See the Executive in Luminary099</a>
  </section>
}
