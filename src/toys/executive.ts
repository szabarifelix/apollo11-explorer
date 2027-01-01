import { capacity, overflow } from '../computers/descent.ts'

export const work = {
  guidance: { label:'Landing guidance', math:true, priority:1 },
  attitude: { label:'Steering', math:false, priority:2 },
  compute: { label:'Orbit math', math:true, priority:3 },
  display: { label:'Display update', math:false, priority:4 },
  backlog: { label:'Radar backlog', math:false, priority:5 },
}
export type Background = 'compute' | 'display' | 'backlog'
type Job = keyof typeof work
export type Queue = { jobs:Job[]; slew:boolean; alarm?:string; recovered?:string; count:number }
export const start:Queue = { jobs:['guidance','attitude'], slew:false, count:0 }
export type Action = { type:'add'|'remove'; job:Background } | { type:'restart'|'reset'|'radar'|'pulse' }
export function executive(q:Queue, action:Action):Queue {
  if (action.type==='reset') return start
  if (action.type==='radar') return { ...q, slew:!q.slew, recovered:undefined }
  if (q.alarm) {
    if(action.type!=='restart') return q
    return { ...start, slew:q.slew, count:q.count+1,
      recovered:`${q.alarm} · Restart complete. Dropped ${q.jobs.length-start.jobs.length} background jobs. Guidance and steering resumed.` }
  }
  if(action.type==='restart' || (action.type==='pulse' && !q.slew)) return q
  const job = action.type==='add'||action.type==='remove' ? action.job : 'backlog'
  const jobs = [...q.jobs]
  if(action.type==='remove') {
    const index = jobs.lastIndexOf(job)
    if(index>=0) jobs.splice(index,1)
  } else {
    // Only jobs that request a vector accumulator scan the VAC pool.
    const math = work[job].math ? jobs.filter(j=>work[j].math).length : 0
    const alarm = overflow({jobs:jobs.length,math})
    if(alarm) return { ...q, alarm, recovered:undefined }
    jobs.push(job)
    jobs.sort((a,b)=>work[a].priority-work[b].priority)
  }
  return {...q,jobs,recovered:undefined}
}
export { capacity }
