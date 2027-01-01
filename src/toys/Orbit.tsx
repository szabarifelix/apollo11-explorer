import { useEffect, useState } from 'react'
import { Flame, Pause, Play, RotateCcw, Undo2 } from 'lucide-react'
import { Term } from '../components/Glossary'
import moon from '../orbits/moon-disc.png'
import { burn, coast, geometry, initialOrbit, radius, type Direction, type Orbit, type Site } from './kepler'

const directions: Record<Direction,string> = {
  Prograde:'Push along your path to speed up.',
  Retrograde:'Push against your motion to slow down.',
  'Radial in':'Push straight toward the Moon’s center.',
  'Radial out':'Push directly away from the Moon’s center.',
}
const challenges = [
  ['Circularize orbit','Bring the high and low points within 5 km. Slow down at the low point to lower the high one.'],
  ['Lower periapsis for PDI','Aim for a low point of 15 ± 2 km for powered descent initiation (PDI). Brake at the high point.'],
  ['Escape lunar orbit','Reach escape speed. Try a big forward burn at the low point. Reaching Earth would also require careful timing and aim.'],
]
const km = (distance:number) => Number.isFinite(distance) ? (distance-radius).toFixed(1)+' km' : 'Unbound'
function Plot({ orbit:o, previous }: { orbit:Orbit; previous?:Orbit }) {
  const { apo, peri, escape, impact } = geometry(o)
  const distance = o.p/(1+o.e*Math.cos(o.angle))
  const scale = 165 / Math.max(distance,Math.min(apo, radius*3))
  function point(orbit:Orbit, angle:number) {
    const d = scale*orbit.p/(1+orbit.e*Math.cos(angle))
    return { x:340+d*Math.cos(orbit.omega+angle), y:212-d*Math.sin(orbit.omega+angle) }
  }
  function line(orbit:Orbit) {
    const limit=orbit.e<1 ? Math.PI : Math.acos(-1/orbit.e)-.01
    return Array.from({length:361},(_,i)=>{
      const {x,y}=point(orbit,limit*(i/180-1))
      return x.toFixed(2)+','+y.toFixed(2)
    }).join(' ')
  }
  const pos=point(o,o.angle)
  const r=radius*scale
  const clipped=apo*scale>180
  return <svg viewBox="0 0 680 424" className="orbit-plot" role="img" aria-label="Lunar orbit with a gold spacecraft, high and low points and a dashed previous orbit">
    <defs><clipPath id="disc"><circle cx="340" cy="212" r={r}/></clipPath></defs>
    {Array.from({length:200},(_,i)=><circle key={i} cx={(i*173.7)%680} cy={i*i*11.7%424} r={i%5*.26+.23} fill="#b9c9e299"/>)}
    <path d="M340 0V424M0 212H680" stroke="#6984a033" strokeDasharray="3 6"/>
    {previous && <polyline fill="none" stroke="#9bb3d5" strokeDasharray="5 6" strokeWidth="1.5" points={line(previous)}/>}
    <polyline fill="none" stroke={impact?'#ff8e72':'#6de5ad'} strokeWidth="2.5" points={line(o)}/>
    <image href={moon} clipPath="url(#disc)" x={340-r} y={212-r} width={r*2} height={r*2}/>
    {[0,Math.PI].map((angle,i)=>{
      const {x,y}=point(o,angle)
      const right=x>340
      if (i && clipped) return null
      return <g key={i} transform={`translate(${x} ${y})`}>
        <circle r="4" fill="white"/>
        <text x={right?13:-13} y={y<195?-13:23} textAnchor={right?'start':'end'} fill="white" stroke="#050a10" paintOrder="stroke" strokeWidth="4" fontSize="16" fontFamily="Plex">{i?'APO':'PERI'} · {Math.round((i?apo:peri)-radius)} km</text>
      </g>
    })}
    <g transform={`translate(${pos.x} ${pos.y}) rotate(${-180/Math.PI*(o.omega+o.angle)+Math.atan2(o.e*Math.sin(o.angle),1+o.e*Math.cos(o.angle))*180/Math.PI})`}>
      <circle r="17" fill="#ffba5433"/>
      <path d="M0 -13L9 10L0 6L-9 10Z" fill="#ffba54" stroke="#131923" strokeWidth="2"/>
    </g>
    {clipped && <text x="20" y="32" fill="#ffba54" fontFamily="Plex" fontSize="16">{escape?'ESCAPE TRAJECTORY':'WIDE ORBIT · APO OFF SCREEN'}</text>}
  </svg>
}

export default function OrbitSandbox() {
  const [orbit,setOrbit]=useState(initialOrbit)
  const [past,history]=useState<Orbit[]>([])
  const [amount,setAmount]=useState(20)
  const [direction,choose]=useState<Direction>('Retrograde')
  const [challenge,select]=useState(0)
  const [playing,play]=useState(false)
  const [last,record]=useState('Ready for ignition')
  const {peri,apo,period,impact,escape}=geometry(orbit)
  const success=!impact && [apo-peri<=5,Math.abs(peri-radius-15)<=2 && !escape,escape][challenge]
  const end=impact||escape
  useEffect(()=>{
    if(!playing) return
    let time=performance.now(), frame=0
    function step(now:number) {
      const dt = Math.min(100,now-time)
      time=now
      setOrbit(o=>coast(o,dt*.24))
      frame=requestAnimationFrame(step)
    }
    frame=requestAnimationFrame(step)
    return ()=>cancelAnimationFrame(frame)
  },[playing])
  function reset() {
    play(false)
    setOrbit(initialOrbit())
    history([])
    record('Ready for ignition')
  }
  function fire(site:Site) {
    play(false)
    history([...past,orbit])
    setOrbit(burn(orbit,direction,amount,site))
    record(`${direction} · ${amount} m/s${site==='Here'?'':' at '+site.toLowerCase()}`)
  }
  const disabled=end || amount>orbit.budget || !amount
  return <div className="toy-grid orbit-toy">
    <div>
      <div className="toy-stage">
        <Plot orbit={orbit} previous={past.at(-1)}/>
        <div className="toy-row orbit-bar">
          <button className="btn" disabled={end} onClick={()=>play(!playing)}>{playing?<Pause size={15}/>:<Play size={15}/>}{playing?'Pause':'Coast'} · 240×</button>
          <span className="fine" role="status">{impact?'Impact course · Undo the burn':escape?'Lunar escape!':last}</span>
          <button className="btn square" title="Undo burn" aria-label="Undo burn" disabled={!past.length} onClick={()=>{
            play(false); setOrbit(past.at(-1)!); history(past.slice(0,-1)); record('Burn undone')
          }}><Undo2 size={16}/></button>
          <button className="btn square" title="Reset orbit" aria-label="Reset orbit" onClick={reset}><RotateCcw size={16}/></button>
        </div>
        <dl className="toy-stats">
          <div><dt>Apoapsis</dt><dd>{km(apo)}</dd></div><div><dt>Periapsis</dt><dd>{km(peri)}</dd></div>
          <div><dt>Eccentricity</dt><dd>{orbit.e.toFixed(4)}</dd></div><div><dt>Period</dt><dd>{escape?'—':(period/60).toFixed(1)+' min'}</dd></div>
        </dl>
      </div>
      <p className="fine toy-note">Only the Moon’s gravity acts here. Each burn changes speed or direction instantly. The gold arrow follows your orbit and the dashed line shows your last path. Apoapsis is the highest point, periapsis the lowest. Eccentricity measures how stretched the orbit is. A circle has zero eccentricity. The period is the time for one lap.</p>
    </div>
    <aside className="toy-panel">
      <div className="toy-row"><span><Term id="delta">Delta-v</Term> budget</span><output>{orbit.budget} m/s</output></div>
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(directions) as Direction[]).map(dir=><button key={dir} className="btn" aria-pressed={dir===direction} onClick={()=>choose(dir)}>{dir}</button>)}
      </div>
      <p className="fine">{directions[direction]}</p>
      <div>
        <label htmlFor="burn">Burn strength <output>{amount} m/s</output></label>
        <input id="burn" type="range" min="1" max="1000" step="1" value={amount} onChange={e=>setAmount(Number(e.target.value))}/>
        <div className="toy-row mt-2">{[-10,-1,1,10].map(n=><button key={n} className="btn" onClick={()=>setAmount(Math.max(1,Math.min(1000,amount+n)))}>{n>0?'+':''}{n}</button>)}</div>
      </div>
      <div className="grid gap-2">
        <button className="btn primary" disabled={disabled} onClick={()=>fire('Here')}><Flame size={17}/>Fire now</button>
        <div className="toy-row">{(['Apoapsis','Periapsis'] as const).map(site=><button key={site} className="btn" disabled={disabled} onClick={()=>fire(site)}>Burn at {site}</button>)}</div>
        {amount>orbit.budget && <p className="fine caution">Over budget. Reduce the burn or reset.</p>}
      </div>
      <hr/>
      <div>
        <label className="toy-caption mb-2" htmlFor="challenge">Quick challenge</label>
        <select id="challenge" className="btn w-full" value={challenge} onChange={e=>{select(+e.target.value);reset()}}>
          {challenges.map(([title],i)=><option value={i} key={title}>{title}</option>)}
        </select>
        <p className="fine mt-2" role="status">{success?<strong className="text-mint">Challenge complete! {orbit.budget} m/s left.</strong>:challenges[challenge][1]}</p>
      </div>
    </aside>
  </div>
}
