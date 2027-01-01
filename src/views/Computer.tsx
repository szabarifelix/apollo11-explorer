import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Box, Cable, Check, ChevronRight, CircuitBoard, Clock3,
  CodeXml, Cpu, Focus, Layers, Lightbulb, Minus, Pause, Play, Plus, Radio, RotateCcw, ScanLine,
  Shuffle, SkipBack, SkipForward, Tags, Unplug, Waves, Zap,
} from 'lucide-react'
import { twoDigits } from '../data/chapters'
import {
  bit, challenges, coreSteps, encode, exampleAddress, flowSteps, instructions, parts, partIds, readSteps,
  routes, selectRope, sourceLink, views, type Part, type View,
} from '../computer/lessons'
import { createComputer, type SceneState } from '../computer/scene'
import '../computer/computer.css'

const tabs = {
  hardware:['Hardware',Box], read:['Rope memory',Waves], weave:['Weave a word',Shuffle],
  erasable:['Erasable memory',CircuitBoard], flow:['Instruction flow',Cpu],
} as const
const icons={rope:Waves, erasable:CircuitBoard, logic:Cpu, clock:Clock3, power:Zap, interface:Unplug, wiring:Cable}
const demos:Record<Part,View>={rope:'read',erasable:'erasable',clock:'flow',logic:'flow',interface:'flow',power:'flow',wiring:'flow'}
const action={hardware:'Explore the hardware',read:'Zoom into the rope',weave:'Weave your own word',erasable:'Write & read a bit',flow:'Follow an instruction'}
const oct=(n:number)=>n.toString(8).padStart(5,'0')
const address=selectRope(exampleAddress)
const groups=(s:string)=>s.match(/.../g)!.join(' ')

function Strand({word,step}:{word:number;step:number}) {
  const {binary,parity}=encode(routes(word))
  const sense=readSteps[step].id==='sense'
  const caught=readSteps[step].id==='register'
  const cell=(digit:string,i:number)=><b key={i} className={sense||caught?digit==='1'?'one':'zero':''}>
    {caught?digit:sense?(digit==='1'?'↑':'–'):'·'}
  </b>
  return <div className="agc-overlay agc-strand">
    <span>{caught?'G':sense?'Sense':'Strand'}</span>
    {Array.from(binary,cell)}
    <span>P</span>{cell(String(parity),15)}
  </div>
}

function Word({word,ready=true}:{word:number;ready?:boolean}) {
  const {binary,octal,parity}=encode(routes(word))
  return <div className="agc-word agc-data" aria-live="polite">
    <div><span>Binary · 15 bits</span><output>{ready?groups(binary):'··· ··· ··· ··· ···'}</output></div>
    <div><span>Octal</span><output>{ready?octal:'– – – – –'}</output></div>
    <div><span>Parity</span><output>{ready?parity:'–'}</output></div>
  </div>
}

type Props={chapter:number;view:string|null;part:string|null;word:string|null}
export default function Computer(props:Props) {
  const {chapter}=props
  const view=views.find(id=>id===props.view)??'hardware'
  const part=view==='hardware'?partIds.find(id=>id===props.part):undefined
  const link=(id:View,query='')=>`#/computer?view=${id}&chapter=${chapter}${query}`
  const partLink=(id:Part)=>link('hardware','&part='+id)
  const [open,setOpen]=useState(true)
  const [labels,setLabels]=useState(true)
  const [failed,setFailed]=useState(false)
  const [write,setWrite]=useState<0|1>(1)
  const [challenge,choose]=useState(0)
  const custom=(view==='read'||view==='weave') && props.word!=null && /^[0-7]{5}$/.test(props.word)
    ? parseInt(props.word,8) : undefined
  const [woven,weave]=useState(custom??0)
  const [focus,highlight]=useState(-1)
  const start={view,custom,step:0,playing:false,paused:false}
  const [playback,setPlayback]=useState(start)
  const changed=playback.view!==view||playback.custom!==custom
  if(changed) {
    setPlayback(start)
    if(custom!==undefined && custom!==woven) { weave(custom); highlight(-1) }
  }
  const {step,playing,paused}=changed?start:playback
  const core=coreSteps(write)
  const steps=view==='flow'?flowSteps:view==='erasable'?core:readSteps
  const last=steps.length-1
  const word=view==='weave'?woven:custom??instructions[0].word
  const target=challenges[challenge]
  const targetRoutes=routes(target)
  function toggleBit(i:number) { weave(previous=>previous^(1<<(14-i))); highlight(i) }
  function seek(n:number) { setPlayback({...start,step:n}) }
  function play() {
    setPlayback({...start,step:step===last?0:step,playing:!playing,paused:playing})
  }
  useEffect(()=>{
    if(!playing) return
    const timer=setTimeout(()=>setPlayback({view,custom,step:step+1,playing:step+1<last,paused:false}),4400)
    return ()=>clearTimeout(timer)
  },[view,custom,playing,step,last])

  const host=useRef<HTMLDivElement>(null)
  const scene=useRef<ReturnType<typeof createComputer>>(undefined)
  const state:SceneState={view,step,playing,paused,open:open||!!part,part,word,focus,write,labels}
  const current=useRef(state)
  useEffect(()=>{ current.current=state; scene.current?.update(state) })
  useEffect(()=>{
    if(failed) return
    const frame=requestAnimationFrame(()=>{
      try {
        scene.current=createComputer(host.current!,current.current,
          id=>{location.hash=partLink(id)},toggleBit,()=>setFailed(true))
      } catch { setFailed(true) }
    })
    return ()=>{
      cancelAnimationFrame(frame)
      scene.current?.dispose()
      scene.current=undefined
    }
  },[failed,chapter])

  function assembly(next:boolean) {
    setOpen(next)
    if(part) location.hash=link('hardware')
  }
  const flow=flowSteps[step]
  const register=view==='read'&&step===last
  const legend=<div className="agc-key"><span>Sense wires</span><span>Through = 1</span><span>Around = 0</span></div>
  const playbackControls=<div className="agc-player">
    <div className="agc-progress">{steps.map(({title},i)=><button key={title} aria-current={step===i?'step':undefined}
      aria-label={`Step ${i+1} · ${title}`} title={title} className={i<=step?'reached':''} onClick={()=>seek(i)}/>)}</div>
    <div className="agc-transport">
      <button aria-label="Previous step" disabled={step===0} onClick={()=>seek(step-1)}><SkipBack/></button>
      <button className="primary" onClick={play}>{playing?<Pause/>:step===last?<RotateCcw/>:<Play/>}{playing?'Pause':step===last?'Replay':'Play'}</button>
      <button aria-label="Next step" disabled={step===last} onClick={()=>seek(step+1)}>Step <SkipForward/></button>
    </div>
  </div>
  return <section className="wrap agc-lab">
    <header>
      <h1>Inside the Computer</h1>
      <a className="back" href={'#/journey/'+chapter}><ArrowLeft size={16}/>Chapter {twoDigits(chapter)}</a>
    </header>
    <nav aria-label="Inside the Computer" className="agc-tabs">
      {views.map(id=>{
        const [label,Icon]=tabs[id]
        return <a key={id} href={link(id)} aria-current={id===view?'page':undefined}><Icon/>{label}</a>
      })}
    </nav>
    <div className="agc-deck">
      <div className="agc-stage blueprint">
        {failed?<div className="no-webgl" role="status"><ScanLine/><h2>3D view unavailable</h2>
          <p>This view needs WebGL 2. You can still explore the parts, step through each lesson and weave a word.</p>
          <button className="btn" onClick={()=>setFailed(false)}>Retry 3D view</button>
        </div>:<>
          <div className="agc-canvas" ref={host}/>
          <div className="agc-tools">
            {view!=='weave'&&<button title="Labels" aria-label="Show labels" aria-pressed={labels} onClick={()=>setLabels(!labels)}><Tags/></button>}
            <button aria-label="Zoom in" onClick={()=>scene.current?.zoom(.82)}><Plus/></button>
            <button aria-label="Zoom out" onClick={()=>scene.current?.zoom(1.22)}><Minus/></button>
            <button title="Reset camera" aria-label="Reset camera" onClick={()=>scene.current?.preset()}><Focus/></button>
          </div>
          {view==='hardware'?<div className="agc-assembly">
            <button aria-pressed={state.open} onClick={()=>assembly(true)}><Layers/>Explode</button>
            <button aria-pressed={!state.open} onClick={()=>assembly(false)}><Box/>Assemble</button>
          </div>:<span className="agc-figure">FIG. 0{views.indexOf(view)+1} / {view==='read'?'ROPE':view==='erasable'?'CORE':view==='weave'?'LOOM':'PATH'}</span>}
          {view==='read'&&<div className="agc-address">B{address.module} · Group {address.group} · Ring {address.core} · Strand {address.strand}</div>}
          <div className="agc-hint">Drag to orbit &nbsp; · &nbsp; Scroll or pinch to zoom</div>
          {view==='erasable'&&<div className="agc-overlay">{core[step].value?'↻ 1 · Clockwise':'↺ 0 · Counterclockwise'}</div>}
          {view==='read'&&<Strand step={step} word={word}/>}
          {view==='weave'&&<div className="agc-overlay">{focus<0?'Select a wire':`Bit ${15-focus} · ${routes(woven)[focus]} · ${bit(routes(woven)[focus])}`}</div>}
          {view==='flow'&&<div className={'agc-overlay lamp '+(step===last?'on':'')}><Lightbulb/> DSKY &nbsp; PROG</div>}
        </>}
      </div>
      <aside className="agc-panel">
        {view==='hardware' && (!part?<div className="agc-section">
          <div className="eyebrow">Block II · Cutaway</div>
          <h2>Apollo Guidance Computer</h2>
          <p>{failed?'Choose a part to learn what it did.':'Select a part to lift it out and see what it did.'}</p>
          <div className="agc-parts">{partIds.map(id=>{
            const Icon=icons[id]
            return <a key={id} href={partLink(id)}><Icon/>{parts[id].title}<ChevronRight/></a>
          })}</div>
          <a className="btn primary" href={link('read')}>{action.read}<ArrowRight/></a>
        </div>:<div className="agc-section" key={part}>
          <a className="agc-back" href={link('hardware')}><ArrowLeft/>All parts</a>
          <div className="eyebrow">{parts[part].slot}</div>
          <h2>{parts[part].title}</h2>
          <p>{parts[part].text}</p><p>{parts[part].detail}</p>
          {part==='rope'&&legend}
          <a className="btn primary" href={link(demos[part])}>{action[demos[part]]}<ArrowRight/></a>
          <a className="agc-next" href={partLink(partIds[(partIds.indexOf(part)+1)%partIds.length])}>Next part <ChevronRight/></a>
        </div>)}
        {view==='weave'&&<div className="agc-section">
          <div className="eyebrow">Challenge {twoDigits(challenge+1)} / {twoDigits(challenges.length)}</div>
          <h2>Weave your own word</h2>
          <p>{failed?'Tap a bit below':'Tap a wire, its end pin or a bit below'} to change its path. Match the target, three bits per octal digit.</p>
          {legend}
          <div className="agc-target"><span>Target · {oct(target)}</span>{groups(encode(targetRoutes).binary)}</div>
          <div className="agc-bits">{routes(woven).map((route,i)=>
            <button key={i} aria-label={`Bit ${15-i}, ${route}`} aria-pressed={!!bit(route)}
              onFocus={()=>highlight(i)} onClick={()=>toggleBit(i)}>{bit(route)}</button>)}</div>
          <Word word={woven}/>
          <div className={woven===target?"agc-score success":"agc-score"} role="status">{woven===target?<><Check/> Word complete!</>:<>{routes(woven).filter((r,i)=>r===targetRoutes[i]).length} / 15 bits matched</>}
            <button onClick={()=>{weave(0);highlight(-1)}}>Clear</button></div>
          <a className="btn primary" href={link('read','&word='+oct(woven))}>Read my word <ArrowRight/></a>
          <button className="agc-next" onClick={()=>{choose((challenge+1)%challenges.length);weave(0);highlight(-1)}}>Next challenge <ChevronRight/></button>
        </div>}
        {view!=='hardware'&&view!=='weave'&&<div className="agc-section">
          <div className="eyebrow">{view==='flow'?'Luminary099':view==='read'?'Rope read':'Erasable'} · Step {twoDigits(step+1)} / {twoDigits(steps.length)}</div>
          <div aria-live="polite" className="agc-caption"><h2>{steps[step].title}</h2><p>{steps[step].text}</p></div>
          {view==='read'&&<>
            {legend}
            <div className="agc-sub">{custom!==undefined?'Practice word':'Eagle · Exchange (XCH)'} / Register G</div>
            <Word ready={register} word={word}/>
          </>}
          {view==='erasable'&&<>
            <div className="agc-choice">{([0,1] as const).map(n=><button key={n} aria-pressed={n===write} onClick={()=>{setWrite(n);seek(0)}}>Write {n}</button>)}</div>
            <div className="agc-status"><b>{core[step].value?'↻ 1':'↺ 0'}</b>{core[step].value?'Clockwise':'Counterclockwise'}<span>{step>=3?'Read '+write:'Read –'}</span></div>
          </>}
          {view==='flow'&&<>
            <div className="agc-code"><div className="agc-sub">Rope address · {flow.address}</div><span>{oct(flow.word)}</span>{flow.code}</div>
            <div className="agc-word">
              <div><span>A</span><output>{oct(flow.a)}</output></div>
              <div><span>Table</span><output>{oct(flow.memory)}</output></div>
              <div><span>PROG</span><output className={step===last?'lit':''}>{step===last?'ON':'OFF'}</output></div>
            </div>
            <a className="agc-source" href={sourceLink(flow.line,chapter)}><CodeXml/>Code Tour · Line {flow.line}<ArrowUpRight/></a>
          </>}
          {playbackControls}
          {view==='read'&&<a className="agc-next" href={link(register&&custom===undefined?'flow':'weave')}>{register&&custom===undefined?'Follow this instruction':action.weave}<ChevronRight/></a>}
        </div>}
      </aside>
    </div>
    <footer><span>Simplified model · {view==='hardware'?state.open?'Both trays face up here. In flight the modules faced inward.':'Cover fitted, labels point inside':view==='flow'?'Example lamp data, transfers slowed':view==='erasable'?'One layer enlarged, timing slowed':view==='read'?'Three rings and sample wires enlarged, timing slowed':'One ring, data wires only. Parity is automatic.'}</span>
      <a href={`#/about?chapter=${chapter}`}>Sources & credits <ArrowUpRight/></a></footer>
    {view==='hardware'&&<dl className="agc-specs">
      {['Fixed memory','Erasable','Dimensions','Weight','Power'].map((label,i)=><div key={label}><dt>{label}</dt><dd>{['36,864 words','2,048 words','61.6 × 31.6 × 15.2 cm','31.8 kg','70 W'][i]}</dd></div>)}
    </dl>}
    {(view==='read'||view==='weave'||part==='rope')&&<div className="agc-notes">
      <article><h3>How do you sew software?</h3>
        <p>At Raytheon, skilled operators, mostly women, threaded and inspected the fine wires. For the sense wiring, a punched tape told a machine where to position the frame. An operator passed a needle through the guide at each stop. The finished module was tested electrically.</p>
        <p>Some engineers called the operators “little old ladies.” MIT accounts describe workers with experience in weaving, watchmaking and wartime electronics.</p>
        <p>That wiring packed a lot into a small space. A pulse could flip a ring, but it couldn’t move a wire. Changing the fixed program meant physically rewiring or replacing a module.</p></article>
      <article><h3>One ring, twelve words</h3>
        <p>Each module had 512 rings made of a magnetic alloy called Mo-Perm. Its 192 sense wires formed 12 strands of 16. Each strand stored one word per ring, with 15 data bits and one parity bit (P) for error checking. In octal (base eight), each group of three data bits makes one digit.</p>
        <p>Eagle’s exchange instruction lives at 06,2015 in octal. That’s bank 06, offset 15 in octal (13 in decimal) from the bank’s start at 2000. Practice words use this same spot in the model only.</p>
        <p>Including parity, all six modules held 73,728 bytes. A phone with 128 GB of storage could fit about 1.7 million copies, counting a billion bytes per GB.</p></article>
    </div>}
    {view==='flow'&&<div className="agc-note"><Radio/><p>Eagle’s T4RUPT_PROGRAM.agc, lines 84–89 in Code Tour. We show the low 15 bits of A. For this example, the preceding CCS tested 40400 and left 37376 in A.</p><a href={`#/computers?craft=lm&chapter=${chapter}`}>Try the live DSKY</a></div>}
  </section>
}
