import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, Search, Star } from 'lucide-react'
import type { Destination } from '../components/Station'
import { Term } from '../components/Glossary'
import { chapters, twoDigits } from '../data/chapters'
import archive from '../data/agc/excerpts.json' with {type:'json'}
import url from '../data/agc/listings.json?url'
import { categories, category, explanations, guideCategory, guideText, ids, normalize, pathFor } from '../code/guide'
import { Listing } from '../code/Listing'
import '../code/code.css'

type File = {path:string; lines:string[]; text:string[]}
type Selection = {path:string; line:number; first?:number}
async function loadFiles(signal:AbortSignal) {
  const response=await fetch(url,{signal})
  if (!response.ok) throw Error()
  const files:Record<string,string>=await response.json()
  return Object.entries(files).map(([path,source])=>{
    const lines=source.replace(/\n$/,'').split('\n')
    return {path,lines,text:lines.map(normalize)}
  })
}
const ship = (program:string)=>program.startsWith('Luminary')?'Eagle':'Columbia'
const size=40
export default function CodeTour({item,chapter,line:requestedLine}:Destination & {line:number}) {
  const [files,setFiles]=useState<File[]>([])
  const [failed,fail]=useState(false)
  const [search,write]=useState('')
  const [craft,filter]=useState('')
  const [group,select]=useState('')
  const [full,browse]=useState<Selection>()
  const [onlyFiles,setOnlyFiles]=useState(false)
  const active=useRef<HTMLButtonElement>(null)
  const query=normalize(search)
  const requested=ids.find(id=>id===item) ?? chapters[chapter-1].code
  useEffect(()=>{
    const controller=new AbortController()
    loadFiles(controller.signal).then(setFiles).catch(()=>{if(!controller.signal.aborted) fail(true)})
    return ()=>controller.abort()
  },[])
  useEffect(()=>{
    browse(undefined)
    setOnlyFiles(false)
    if(requestedLine) {
      write('')
      filter('')
      select('')
    }
  },[item,chapter,requestedLine])
  const guides=ids.filter(id=>pathFor(id).startsWith(craft) && (!group || guideCategory(id)===group) && guideText[id].includes(query))
  const results=useMemo(()=>files.flatMap(file=>{
    const {path,text}=file
    if(!path.startsWith(craft) || group && category(path.split('/')[1])!==group) return []
    const hits:number[]=[]
    if(query) text.forEach((s,i)=>{ if(s.includes(query)) hits.push(i+1) })
    if(!hits.length && !normalize(path).includes(query)) return []
    return [{file,hits}]
  }),[files,query,craft,group])
  const fileView=(onlyFiles && results.length>0) || !guides.length || !!full
  const result=results.find(r=>r.file.path===full?.path) ?? results[0]
  const file=result?.file, hits=result?.hits ?? []
  const line=full?.path===file?.path && full ? full.line : hits[0] ?? 1
  const first=full?.first ?? Math.max(1,line-6)
  const id=guides.includes(requested) ? requested : guides[0]
  const routine=archive.files[id]
  function clear() { browse(undefined); setOnlyFiles(false); write(''); filter(''); select('') }
  function open(path:string,line:number,first?:number) {
    if(!results.some(r=>r.file.path===path)) clear()
    setOnlyFiles(true)
    browse({path,line,first})
  }
  function page(delta:number) {
    const start=Math.max(1,first+delta*size)
    open(file.path,start,start)
  }
  useEffect(()=>{
    const current=active.current
    if(current) current.parentElement!.scrollTop=Math.max(0,current.offsetTop)
  },[fileView,id,file?.path])
  function reveal(n:number) {
    const row=document.querySelector(`.listing [data-line="${n}"]`)
    const comment=row?.querySelector('.historic')
    if(row instanceof HTMLButtonElement) row.click()
    ;(comment ?? row)?.scrollIntoView({block:'center',inline:comment?'center':'nearest'})
  }
  useEffect(()=>{
    if(requestedLine && !fileView && id===requested) {
      const frame=requestAnimationFrame(()=>reveal(requestedLine))
      return ()=>cancelAnimationFrame(frame)
    }
  },[requested,requestedLine,id,fileView])
  const index=hits.indexOf(line)
  const fileIndex=results.indexOf(result)
  const total=results.reduce((count,r)=>count+r.hits.length,0)
  const preceding=results.slice(0,fileIndex).reduce((count,r)=>count+r.hits.length,0)
  function jump(delta:number) {
    const next=delta>0 ? hits.find(n=>n>line) : hits.filter(n=>n<line).at(-1)
    if(next) return open(file.path,next)
    // Continue through the filtered files, skipping filename-only matches.
    for(let step=1;step<=results.length;step++) {
      const r=results[(fileIndex+delta*step+results.length)%results.length]
      const target=r.hits.at(delta>0?0:-1)
      if(target) return open(r.file.path,target)
    }
  }
  return <section className="wrap tour">
    <a className="back" href={`#/journey/${chapter}`}><ArrowLeft size={16}/>Chapter {twoDigits(chapter)} · {chapters[chapter-1].short}</a>
    <div className="tour-heading">
      <h1>Code Tour</h1>
      <div className="famous"><Star size={15}/> From the listings
        {(['ignition','guidance'] as const).map(key=><button key={key} onClick={()=>{
          clear()
          const focus=key==='ignition'?45:179
          location.hash=`/code/${key}?chapter=${chapter}&line=${focus}`
          if(key===requested && requestedLine===focus) requestAnimationFrame(()=>reveal(focus))
        }}>{key==='ignition'?'Burn, baby, burn':'I hope hope hope'}</button>)}
      </div>
    </div>
    <div className="tour-filters">
      <label className="search"><Search size={18}/><input aria-label="Search source and annotations" type="search" value={search}
        placeholder="Search files, routines, code and notes" onChange={e=>{browse(undefined);write(e.target.value)}}/></label>
      <select aria-label="Spacecraft" value={craft} onChange={e=>{browse(undefined);filter(e.target.value)}}>
        <option value="">Both spacecraft</option><option value="Comanche055">Columbia · Comanche055</option><option value="Luminary099">Eagle · Luminary099</option>
      </select>
      <select aria-label="Category" value={group} onChange={e=>{browse(undefined);select(e.target.value)}}>
        <option value="">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}
      </select>
    </div>
    <div className="tour-grid">
      <aside className="library">
        <div className="library-tabs">
          <button aria-pressed={!fileView} disabled={!guides.length} onClick={()=>{browse(undefined);setOnlyFiles(false)}}>Guided · {guides.length}</button>
          <button aria-pressed={fileView} disabled={!results.length} onClick={()=>setOnlyFiles(true)}>Files · {results.length}</button>
        </div>
        <div className="library-list">
          {fileView ? results.map(({file:f,hits:h})=>
            <button key={f.path} ref={f===file?active:null} aria-current={f===file?'true':undefined} onClick={()=>open(f.path,h[0]??1)}>
              <small>{ship(f.path)} · {h.length===1?'1 matching line':h.length?h.length+' matching lines':f.lines.length+' lines'}</small>
              <span className="filename">{f.path.split('/')[1]}</span>
            </button>) :
            guides.map(key=><button key={key} ref={key===id?active:null} aria-current={key===id?'true':undefined}
              onClick={()=>{location.hash=`/code/${key}?chapter=${chapter}`}}>
              <small>{ship(pathFor(key))} · {guideCategory(key)}</small>{archive.files[key].title}
            </button>)}
        </div>
        {failed && <p role="alert">Couldn’t load the local listings. Guided excerpts are still available.</p>}
        {(search || craft || group) && <button className="reset-search" onClick={clear}>Clear filters</button>}
      </aside>
      {!fileView ? <article key={id}>
        <div className="eyebrow">{ship(routine.program)} / {routine.program}</div>
        <h2>{routine.title}</h2><p>{routine.note}</p>
        <Legend/>
        {routine.sections.map((s,i)=><Listing key={s.first} section={s} annotation={explanations[id][i]} path={pathFor(id)} query={query}
          open={files.length?line=>{
            open(pathFor(id),line)
            requestAnimationFrame(()=>document.querySelector('.file-controls')?.scrollIntoView({block:'start'}))
          }:undefined}/>)}
      </article> : file ? <article>
        <div className="eyebrow">{ship(file.path)} / {file.path.split('/')[0]}</div>
        <h2 className="file-title">{file.path.split('/')[1]}</h2>
        <div className="file-controls">
          <button disabled={first===1} onClick={()=>page(-1)}><ChevronLeft/>Earlier</button>
          <span>{first}–{Math.min(first+size-1,file.lines.length)} of {file.lines.length}</span>
          <button disabled={first+size>file.lines.length} onClick={()=>page(1)}>Later<ChevronRight/></button>
          {!!total && <div>
            <button aria-label="Previous match" disabled={total===1 && index===0} onClick={()=>jump(-1)}><ChevronLeft/></button>
            {index>=0 && `${preceding+index+1} / `}{total} {total===1?'match':'matches'}
            <button aria-label="Next match" disabled={total===1 && index===0} onClick={()=>jump(1)}><ChevronRight/></button>
          </div>}
        </div>
        <Legend/>
        <Listing key={file.path+':'+first+':'+line} section={{first,focus:line,lines:file.lines.slice(first-1,first-1+size)}} path={file.path} query={query}/>
      </article> : <article role="status"><h2>{files.length?'No matches':failed?'Files unavailable':'Loading source files…'}</h2>
        <p>Try a shorter search or clear the spacecraft and category filters.</p></article>}
    </div>
  </section>
}

function Legend() {
  return <p className="legend">Select a line of <Term id="assembly">assembly</Term> to explore. <span className="symbol">Labels</span> name places, <span className="operation">instructions</span> tell the computer what to do and <span className="remark"># comments</span> are for people.</p>
}
