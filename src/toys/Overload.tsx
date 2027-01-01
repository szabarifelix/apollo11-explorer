import { useEffect, useReducer } from 'react'
import { Minus, Plus, RotateCcw, ShieldCheck, TriangleAlert } from 'lucide-react'
import { Term } from '../components/Glossary'
import { capacity, executive, start, work, type Background } from './executive'

export default function Overload({chapter}:{chapter:number}) {
  const [q,send]=useReducer(executive,start)
  const {jobs,slew,alarm,recovered}=q
  const math=jobs.filter(j=>work[j].math)
  useEffect(()=>{
    if(alarm) {
      const restart=setTimeout(()=>send({type:'restart'}),3500)
      return ()=>clearTimeout(restart)
    }
    if(!slew) return
    const timer=setInterval(()=>send({type:'pulse'}),1200)
    return ()=>clearInterval(timer)
  },[alarm,slew])
  function adjust(job:Background) {
    const name=work[job].label
    return <div className="toy-row">
      <span>{name}</span>
      <button className="btn square ml-auto" aria-label={'Remove '+name} disabled={!!alarm || !jobs.includes(job)} onClick={()=>send({type:'remove',job})}><Minus size={16}/></button>
      <output>{jobs.filter(j=>j===job).length}</output>
      <button className="btn square" aria-label={'Add '+name} disabled={!!alarm} onClick={()=>send({type:'add',job})}><Plus size={16}/></button>
    </div>
  }
  return <div className="toy-grid overload">
    <div className="toy-panel queue">
      <div className="toy-row"><h2>Priority queue</h2><span className="toy-caption">Restarts · {q.count}</span></div>
      <div className="toy-row toy-caption"><span><Term id="coreSet">Core sets</Term> · job slots</span><output>{jobs.length} / {capacity.jobs}</output></div>
      <ol className="slots">
        {Array.from({ length:capacity.jobs },(_,i)=>{
          const job=jobs[i], protectedJob=start.jobs.includes(job)
          return <li key={i} data-state={!job?'empty':protectedJob?'protected':alarm?'drop':'low'}>
            <span>0{i}</span><div>{job?work[job].label:'Available'}<small>{job?(protectedJob?'Restart protected':alarm?'Discarding':'Background'):'Free slot'}</small></div>
            {protectedJob && <ShieldCheck size={18}/>}
          </li>
        })}
      </ol>
      <div className="toy-row toy-caption"><span><Term id="VAC"/> areas · math workspaces</span><output>{math.length} / {capacity.math}</output></div>
      <div className="vac">{Array.from({length:capacity.math},(_,i)=>
        <div key={i} data-used={!!math[i]}>{i===0?'Guidance':math[i]?'Orbit':'Free'}</div>)}</div>
      <div className={'report '+(alarm?'alarm':'')} role="status">
        {alarm?<><TriangleAlert/><div><strong>{alarm} · {alarm==='1201'?'No VAC areas':'No core sets'}</strong>
          <p>Request blocked. Automatic restart in progress…</p></div></>:<><ShieldCheck/><div><strong>Landing guidance running</strong>
          <p>{recovered || (slew?'Stray radar counts take time away from other work. Watch the queue fill.':'The Executive runs urgent jobs first. Jobs at the back can wait.')}</p></div></>}
      </div>
    </div>
    <aside className="toy-panel">
      <div className="toy-row"><h2>Workload</h2><button className="btn square" onClick={()=>send({type:'reset'})}><RotateCcw size={15}/>Reset</button></div>
      <button className="switch" role="switch" aria-checked={slew} onClick={()=>send({type:'radar'})}><span>Rendezvous radar · {slew?'SLEW':'LGC'}</span><i/></button>
      <p className="fine">Switch from lunar guidance computer control (LGC) to manual pointing (SLEW) to simulate the overload. Switch back to stop new backlog.</p>
      <hr/>
      {adjust('display')}{adjust('compute')}{adjust('backlog')}
      <p className="fine"><strong>Try 1201.</strong> Add orbit math until a sixth job needs a VAC, a scratchpad for calculations. <strong>Try 1202.</strong> Add display jobs until a ninth job needs a core set.</p>
      <a className="inline-link" href={`#/computers?craft=lm&scenario=1202&chapter=${chapter}`}>Replay all five alarms →</a>
    </aside>
    <p className="fine"><strong>Why the landing continued.</strong> Hal Laning designed the <Term id="Executive"/>. MIT’s software team, led by Margaret Hamilton, built in restart protection. The computer cleared unfinished work and restarted selected tasks from saved points. Houston saw guidance recover and gave the crew the go-ahead.</p>
    <p className="fine"><strong>Lab model.</strong> Landing procedures called for SLEW or automatic tracking (AUTO). Out-of-step electrical signals stole computer time in either mode. “Radar backlog” represents delayed work. The queue, priorities and timing are illustrative.</p>
  </div>
}
