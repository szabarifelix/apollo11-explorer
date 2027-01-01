import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Pause, Play, RotateCcw } from 'lucide-react'
import { Term } from '../components/Glossary'
import { adjust, checks, fly, newFlight, type Flight } from './landing'
import { landscape, paint } from './drawLanding'

const goals = ['Both feet on the pad', 'Vertical speed ≤ 2 m/s', 'Sideways speed ≤ 1.2 m/s', 'Pitch within 8° of level']
const keys: Record<string, ['pitch' | 'power', number]> = {
  ArrowLeft: ['pitch', -1], ArrowRight: ['pitch', 1], ArrowUp: ['power', 1], ArrowDown: ['power', -1],
}
function toggle(f: Flight) {
  if (f.mode === 'landed' || f.mode === 'crash') Object.assign(f, newFlight(), { assist: f.assist })
  f.mode = f.mode === 'flying' ? 'paused' : 'flying'
}
export default function Lander() {
  const canvas = useRef<HTMLCanvasElement>(null)
  function start() {
    update(toggle)
    if(live.current.mode==='flying' && matchMedia('(max-width: 850px)').matches) {
      canvas.current?.closest('.toy-stage')?.scrollIntoView({block:'start'})
    }
  }
  const live = useRef(newFlight())
  const [f, show] = useState(newFlight)
  const dirty = useRef(true)
  const held = useRef(new Map<string, number>())
  function update(change: (f:Flight) => void) {
    change(live.current)
    dirty.current = true
    show({ ...live.current })
  }
  function hold(key:string) {
    const [axis, sign] = keys[key]
    held.current.set(key, performance.now()+200)
    update(s => adjust(s, axis, sign*(axis==='pitch' ? 3 : 2)))
  }
  useEffect(() => {
    const context = canvas.current!.getContext('2d')!
    context.setTransform(2,0,0,2,0,0)
    const background = landscape()
    const state = live.current
    let frame = 0, last = performance.now(), reported = 0
    function step(now:number) {
      let dt = Math.max(0, Math.min(.08, (now-last)/1000))
      last = now
      const flying = state.mode === 'flying'
      held.current.forEach((start, key) => {
        if (now < start) return
        const [axis, sign] = keys[key]
        adjust(state, axis, sign*dt*(axis==='pitch' ? 30 : 36))
        dirty.current = true
      })
      while (dt > 0 && flying) {
        const part = Math.min(1/120, dt)
        fly(state, part)
        dt -= part
      }
      if (state.mode === 'landed' || state.mode === 'crash') held.current.clear()
      if (flying || dirty.current) {
        paint(context, background, state)
        dirty.current = false
        if (now-reported > 60 || state.mode !== 'flying') {
          show({ ...state })
          reported = now
        }
      }
      frame = requestAnimationFrame(step)
    }
    function keydown(event:KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey || document.querySelector('dialog[open]')) return
      if (event.code === 'Space' && !(event.target as Element).closest('button,a,input')) {
        event.preventDefault()
        if (!event.repeat) update(toggle)
      } else if (Object.hasOwn(keys,event.key) && !['landed','crash'].includes(state.mode)) {
        event.preventDefault()
        if (!event.repeat) hold(event.key)
      }
    }
    function keyup(e:KeyboardEvent) { held.current.delete(e.key) }
    function pause() {
      held.current.clear()
      if (state.mode === 'flying') update(toggle)
    }

    function pauseDialog() { if (document.querySelector('dialog[open]')) pause() }
    window.addEventListener('focusin',pauseDialog)
    window.addEventListener('keydown',keydown)
    window.addEventListener('keyup',keyup)
    window.addEventListener('blur',pause)
    document.addEventListener('visibilitychange',pause)
    frame=requestAnimationFrame(step)
    return () => {
      window.removeEventListener('focusin',pauseDialog)
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown',keydown)
      window.removeEventListener('keyup',keyup)
      window.removeEventListener('blur',pause)
      document.removeEventListener('visibilitychange',pause)
    }
  }, [])
  const flying = f.mode === 'flying', done = f.mode === 'landed' || f.mode === 'crash'
  const safe = checks(f)
  function steer(direction:'Left'|'Right') {
    const key = 'Arrow'+direction
    return <button className="btn" aria-label={'Pitch '+direction.toLowerCase()} disabled={done}
      onPointerDown={e=>{ e.currentTarget.setPointerCapture(e.pointerId); hold(key) }}
      onLostPointerCapture={()=>held.current.delete(key)}
      onClick={e=>{ if (!e.detail) update(s=>adjust(s,'pitch',keys[key][1]*3)) }}>
      {direction==='Left'?<ArrowLeft size={18}/>:<ArrowRight size={18}/>}</button>
  }
  return <div className="toy-grid">
    <div>
      <div className="toy-stage">
        <dl className="toy-stats">
          <div><dt><Term id="altitude">Altitude</Term></dt><dd>{f.height.toFixed(1)} <small>m</small></dd></div>
          <div><dt>Vertical</dt><dd className={safe[1]?'':'caution'}>{f.vy.toFixed(1)} <small>m/s</small></dd></div>
          <div><dt>Horizontal</dt><dd className={safe[2]?'':'caution'}>{f.vx.toFixed(1)} <small>m/s</small></dd></div>
          <div><dt>Fuel</dt><dd className={f.fuel<20?'caution':''}>{Math.ceil(f.fuel)}<small> %</small></dd></div>
        </dl>
        <div className="flight-screen">
          <canvas width="1600" height="864" ref={canvas} aria-label="Eagle above the landing pad at Tranquility Base"/>
          {!done && <div className="flight-tag toy-caption">{f.mode} · {Math.abs(f.x).toFixed(0)} m {f.x<0?'left':'right'} of center</div>}
          {done && <div className="outcome" role="status"><h2>{f.mode==='landed'?'Eagle has landed!':'Crash landing'}</h2><p>{f.message}</p>
            <div className="eyebrow">Score · {f.score} / 1000</div><button className="btn primary" onClick={start}>Fly again</button></div>}
        </div>
      </div>
      <p className="fine toy-note">Training simulation · Neil Armstrong used P66 to choose how fast to descend. Here the pad and landing limits are game rules. Negative speeds mean down or left.</p>
    </div>
    <aside className="toy-panel">
      <div className="toy-row">
        <button className="btn primary" onClick={start}>{flying?<Pause size={17}/>:<Play size={17} fill="currentColor"/>}
          {flying?'Pause':done?'Replay':f.mode==='paused'?'Resume':'Start descent'}</button>
        <button className="btn square" title="Reset flight" aria-label="Reset flight" onClick={()=>{held.current.clear(); update(s=>Object.assign(s,newFlight()))}}><RotateCcw size={17}/></button>
      </div>
      <button className="switch" role="switch" aria-checked={f.assist} disabled={done} onClick={()=>update(s=>{s.assist=!s.assist})}>P66 descent assist<i/></button>
      <div>
        <label htmlFor="power">{f.assist?'Descent rate':'Throttle'} <output>{f.assist?f.rate.toFixed(1)+' m/s':Math.round(f.power)+'%'}</output></label>
        <input id="power" type="range" min={f.assist ? .5 : 0} max={f.assist?6:100} step={f.assist ? .1 : 1} value={f.assist?f.rate:f.power} disabled={done}
          onChange={e=>update(s=>{s[s.assist?'rate':'power']=Number(e.target.value)})}/>
        <p className="fine">{f.assist?`Auto throttle · ${f.power.toFixed(0)}% · ↑ slower / ↓ faster`:'↑ more / ↓ less · 45% holds speed when level'}</p>
      </div>
      <div>
        <div className="toy-row mb-2"><strong><Term id="pitch">Pitch</Term></strong><output>{Math.round(f.pitch)}°</output></div>
        <div className="toy-row">{steer('Left')}<button className="btn" disabled={done} onClick={()=>update(s=>{s.pitch=0})}>Level</button>{steer('Right')}</div>
      </div>
      <hr/>
      <div className="flight-checks">
        <span className="toy-caption mb-1">Touchdown checklist</span>
        {goals.map((goal,i)=><div key={goal}>{safe[i]?<CheckCircle2 className="safe"/>:<Circle/>}{goal}</div>)}
      </div>
      <p className="fine">Coast right toward the pad. Tilt left briefly to brake, then level out. Use the arrow keys or touch controls.</p>
    </aside>
  </div>
}
