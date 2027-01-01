import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  ArrowLeft, ArrowUpRight, Camera, ChevronDown, CodeXml, Cpu, Earth, Flag, Gauge, Link2,
  Crosshair, Maximize, Minimize, Minus, Moon, Orbit, Pause, Play, Plus, Rocket, RotateCcw, Route,
  Satellite, ScanLine, SkipBack, SkipForward, Unlink, Waves, Wind, MoveUpRight, MoveDownRight,
} from 'lucide-react'
import type { Destination } from '../components/Station'
import { Term } from '../components/Glossary'
import { chapters, twoDigits } from '../data/chapters'
import { flight } from '../orbits/flight'
import { clock, milestones, phaseAt, scrubPosition, scrubTime, startTime, T } from '../orbits/mission'
import { createScene, recommended, type CameraMode } from '../orbits/scene'
import '../orbits/orbits.css'

const icons = [Rocket,Earth,MoveUpRight,Route,Moon,Unlink,MoveDownRight,Flag,Satellite,Crosshair,Link2,Orbit,Wind,Waves]
const presets = {
  overview: 'Earth–Moon overview', lunar: 'Lunar orbit · Columbia', eagle: 'Eagle descent · Tranquility Base', free: 'Free camera',
}
const speeds = [1,10,100,1000,10000]

function Telemetry({ time, seek }: { time: number; seek: (t: number) => void }) {
  const phase = phaseAt(time)
  const { lm, altitude, velocity, moon, transfer } = flight(time)
  const landing = time>=T.pdi && time<T.touchdown
  const scenario = phase.id==='alarm' ? '1202' : landing ? phase.program.toLowerCase() : ''
  const chapter = phase.chapter
  return <aside className="flight-data">
    <div className="tracking"><span className="signal" />{lm ? 'Eagle' : 'Columbia'}<span>/</span>{lm ? 'Lunar module' : time<T.prepare ? 'Command & service' : 'Command module'}</div>
    <h2>{phase.title}{phase.id==='pdi' && <> <Term id="PDI"/></>}</h2>
    <p>{phase.text}</p>
    <dl>
      <div>
        <dt>{moon?'Lunar':'Earth'} {transfer?'distance':'altitude'}</dt>
        <dd>{altitude>0 && altitude<1 ? <>{Math.round(altitude*1000)} <small>m</small></> :
          <>{altitude.toLocaleString('en-US',{maximumFractionDigits: altitude<100 ? 2 : 0})} <small>km</small></>}</dd>
      </div>
      <div>
        <dt>Speed</dt>
        <dd>{velocity>0 && velocity<.1 ? <>{(velocity*1000).toFixed(1)} <small>m/s</small></> :
          <>{velocity.toFixed(2)} <small>km/s</small></>}</dd>
      </div>
      <div className="program">
        <dt><Term id="AGC" /> program</dt>
        <dd>{phase.program} <small>{phase.task}</small></dd>
        {landing && <div className="program-steps" aria-label="Landing programs">
          {['pdi','p64','p66'].map((id,i)=><button key={id} onClick={()=>seek(T[id])}
            aria-pressed={phase.program===['P63','P64','P66'][i]}>{['P63','P64','P66'][i]}</button>)}
        </div>}
      </div>
    </dl>
    <nav aria-label="Explore this phase">
      <a href={`#/journey/${chapter}`}><Route/>Chapter {twoDigits(chapter)}</a>
      <a href={`#/computers?craft=${lm?'lm':'cm'}${scenario?'&scenario='+scenario:''}&chapter=${chapter}`}><Cpu/>DSKY</a>
      {phase.code && <a href={`#/code/${phase.code}?chapter=${chapter}`}><CodeXml/>Code</a>}
    </nav>
  </aside>
}

export default function Orbits({ item, chapter }: Destination) {
  const start = startTime(item)
  const [time,setTime] = useState(start)
  const [playing,setPlaying] = useState(false)
  const [speed,setSpeed] = useState(start>=T.pdi && start<T.touchdown ? 10 : 100)
  const [camera,setCamera] = useState<CameraMode>(recommended(start))
  const [failed,setFailed] = useState(false)
  const [expanded,setExpanded] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const view = useRef<ReturnType<typeof createScene>>(undefined)
  const current = useRef(start)
  const auto = useRef(true)
  const steps = useRef<HTMLDivElement>(null)
  const position = scrubPosition(time)
  const index = Math.floor(position)
  const ended = time>=T.splashdown

  useEffect(()=>{
    const list = steps.current!
    const active = list.children[index] as HTMLElement
    // On small screens the milestone strip scrolls independently of the page.
    const center = () => {
      list.scrollLeft = active.offsetLeft-list.offsetLeft+(active.offsetWidth-list.clientWidth)/2
    }
    const observer = new ResizeObserver(center)
    observer.observe(list)
    return ()=>observer.disconnect()
  },[index])

  useEffect(()=>{
    if (failed) return
    const node = host.current!
    // Defer setup so a development Strict Mode probe allocates no context.
    const frame = requestAnimationFrame(()=>{
      try {
        view.current = createScene(node,current.current,()=>{auto.current=false; setCamera('free')},()=>setFailed(true))
      } catch { setFailed(true) }
    })
    return ()=>{ cancelAnimationFrame(frame); view.current?.dispose(); view.current=undefined }
  },[failed])
  useEffect(()=>{
    if (!expanded) return
    function escape(event: KeyboardEvent) { if (event.key==='Escape') setExpanded(false) }
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[expanded])

  function show(t: number, reset=false) {
    const next = recommended(t)
    view.current?.update(t)
    if (reset || (auto.current && next!==recommended(current.current))) {
      auto.current=true
      view.current?.preset(next)
      setCamera(next)
    }
    current.current=t
    setTime(t)
  }
  function seek(t: number) {
    setPlaying(false)
    show(t,true)
  }
  function scrub(t: number) {
    setPlaying(false)
    show(t)
  }
  useEffect(()=>{
    if (!playing) return
    let frame: number, last=performance.now()
    function advance(now: number) {
      const dt = document.hidden ? 0 : Math.min(.25,Math.max(0,now-last)/1000)
      last=now
      const next = Math.min(T.splashdown,current.current+dt*speed)
      show(next)
      if(next>=T.splashdown) setPlaying(false)
      else frame=requestAnimationFrame(advance)
    }
    frame=requestAnimationFrame(advance)
    return ()=>cancelAnimationFrame(frame)
  },[playing,speed])
  function toggle() {
    if(ended) show(0,true)
    setPlaying(!playing)
  }
  function selectCamera(next: CameraMode) {
    auto.current=false
    setCamera(next)
    view.current?.preset(next)
  }
  return <section className={`wrap orbits ${expanded?'expanded':''}`}>
    <header className="orbit-heading">
      <div><h1>Moon &amp; Orbits</h1><p className="replay-note">Simulation · Estimated readings and example programs</p></div>
      <a className="back" href={`#/journey/${chapter}`}><ArrowLeft size={16}/> <span>Chapter {twoDigits(chapter)}<span> · {chapters[chapter-1].short}</span></span></a>
    </header>
    <div className="flight-deck">
      <div className="flight-display">
        <div className="space">
          {failed ? <div className="no-webgl" role="status"><ScanLine/><h2>3D view unavailable</h2>
            <p>This view needs WebGL 2 and hardware acceleration. You can still play the mission and explore every milestone below.</p>
            <button className="btn" onClick={()=>{auto.current=true; setCamera(recommended(time)); setFailed(false)}}>Retry 3D view</button>
          </div> : <>
            <div className="viewport" ref={host}>
              <div data-tag="earth" hidden>Earth</div><div data-tag="moon" hidden>Moon</div>
              <div data-tag="cm" className="craft-tag" hidden>Columbia</div>
              <div data-tag="lm" className="craft-tag" hidden>Eagle</div>
              <div data-tag="base" hidden><i/><span>Tranquility Base<small>Sea of Tranquility</small></span></div>
            </div>
            <label className="camera-select"><Camera size={16}/><span>{camera==='eagle'?'Eagle descent':presets[camera]}</span><ChevronDown size={15}/>
              <select aria-label="Camera preset" value={camera} onChange={event=>selectCamera(event.target.value as CameraMode)}>
                {Object.entries(presets).map(([id,name])=><option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <div className="camera-tools">
              <button aria-label="Zoom in" onClick={()=>view.current?.zoom(.83)}><Plus/></button>
              <button aria-label="Zoom out" onClick={()=>view.current?.zoom(1.2)}><Minus/></button>
              <button aria-label="Reset camera" title="Resume automatic camera" onClick={()=>show(current.current,true)}><RotateCcw/></button>
            </div>
            <div className="orbit-hint">Drag to rotate <b>·</b> Scroll or pinch to zoom</div>
          </>}
          <button className="expand-view" aria-label={expanded?'Exit expanded view':'Expand view'} onClick={()=>setExpanded(!expanded)}>{expanded?<Minimize/>:<Maximize/>}</button>
        </div>
        <Telemetry time={time} seek={seek}/>
      </div>
      <section className="flight-timeline" aria-label="Mission timeline">
        <div className="transport">
          <div className="transport-buttons">
            <button aria-label="Previous milestone" disabled={time<=0} onClick={()=>seek(milestones[Math.ceil(position)-1].time)}><SkipBack/></button>
            <button className="play" aria-label={playing?'Pause':ended?'Replay':'Play'} onClick={toggle}>{playing?<Pause/>:ended?<RotateCcw/>:<Play/>}</button>
            <button aria-label="Next milestone" disabled={ended} onClick={()=>seek(milestones[index+1].time)}><SkipForward/></button>
          </div>
          <div className="elapsed"><span>Mission elapsed <b>· <Term id="GET"/></b></span><output>{clock(time)}</output></div>
          <div className="warp" role="group" aria-label="Time warp">
            <span><Gauge size={16}/>Time warp</span>
            {speeds.map(n=><button key={n} aria-pressed={speed===n} onClick={()=>setSpeed(n)}>{n}×</button>)}
          </div>
        </div>
        <div className="rail" style={{'--progress':100*position/(milestones.length-1)+'%'} as CSSProperties}>
          <div className="rail-line"/>
          <input type="range" min={0} step="any" max={milestones.length-1} aria-label="Mission elapsed time" aria-valuetext={clock(time)}
            value={position} onChange={event=>scrub(scrubTime(Number(event.target.value)))}
            onKeyDown={e=>{
              if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)) {
                e.preventDefault()
                const step = e.shiftKey ? 60 : 1
                scrub(Math.min(T.splashdown,Math.max(0,time+(['ArrowRight','ArrowUp'].includes(e.key)?step:-step))))
              }
            }}/>
        </div>
        <div className="milestones" ref={steps}>
          {milestones.map(({id,time:t,label,title},i)=>{
            const Icon = icons[i]
            return <button key={id} title={title+' · '+clock(t)} aria-current={index===i?'step':undefined}
              className={index>i?'passed':''} onClick={()=>seek(t)}><Icon/>{label}</button>
          })}
        </div>
      </section>
    </div>
    <footer><span>Spacecraft and orbits enlarged · Milestones spaced evenly · Times from launch</span>
      <a href={`#/about?chapter=${chapter}`}>Sources &amp; credits <ArrowUpRight size={14}/></a>
    </footer>
  </section>
}
