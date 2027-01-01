import { useState } from 'react'
import { ExternalLink, FileText } from 'lucide-react'
import archive from '../data/agc/excerpts.json' with {type:'json'}
import { normalize } from './guide'

const instructions: Record<string,string> = {
  TC:'Transfer control to another routine and remember where to return.',
  TCF:'Jump to another location without saving a new return address.',
  CA:'Copy a number from memory into the accumulator, the computer’s main working register.',
  CAF:'Load a constant from fixed memory into the working register.',
  CS:'Load the value with its bits flipped. That reverses its sign in this computer’s number system.',
  TS:'Store the working number in memory. An overflow can make the computer skip the next instruction.',
  AD:'Add a number to the one in the working register.',
  ADS:'Add the working number to a memory value and save the result in both places.',
  EXTEND:'Use the extra set of instructions to read the next operation.',
  INDEX:'Adjust the next instruction using a stored number, often to pick an item from a table.',
  OCT:'Write a constant using base eight. Only digits 0 through 7 are used.',
  DEC:'Write a number using ordinary base ten.',
  BANK:'Choose a bank, a numbered section of fixed memory.',
  CADR:'Supply a fixed-memory address for another routine to use.',
  INHINT:'Temporarily prevent interruptions while changing shared information.',
  CCS:'Check the sign or zero value of a number to decide which instruction runs next.',
  DCA:'Load two memory words together for a longer number.',
  DXCH:'Exchange two working registers with two words in memory.',
  XCH:'Swap the working number with a value in memory.',
  MASK:'Keep only the bits selected by a pattern.',
  BZF:'Jump if the working number is zero.',
  BZMF:'Jump if the working number is negative or zero.',
  ERASE:'Reserve space in memory that the computer can change.',
  SETLOC:'Tell the assembler where to put the instructions that follow.',
}
function parts(source:string) {
  const pos=source.indexOf('#')
  const comment=pos<0?'':source.slice(pos)
  const code=pos<0?source:source.slice(0,pos)
  const [,label,space,op,rest]=code.match(/^(\S*)(\s*)(\S*)(.*)$/)!
  return {label,space,op,rest,comment}
}
const special = /^#\s*(BURN, BABY, BURN -- MASTER IGNITION ROUTINE|TEMPORARY, I HOPE HOPE HOPE|OFF TO SEE THE WIZARD\.\.\.|\*\* CHARLEY, COME IN HERE|TRASHY LITTLE SUBROUTINES)\s*$/
function Source({source}:{source:string}) {
  const {label,space,op,rest,comment}=parts(source)
  return <><span className="symbol">{label}</span>{space}<span className="operation">{op}</span>
    <span className={/BANK|SETLOC/.test(op)?'address':''}>{rest}</span>
    <span className={special.test(comment)?'historic':/^#+\s*Pages?\b/i.test(comment)?'address':'remark'}>{comment}</span></>
}
function explain(source:string) {
  const {label,op,comment}=parts(source)
  if (instructions[op]) return op+' · '+instructions[op]
  if (label) return label+' names this location so other lines can refer to it.'
  if (comment) return 'Text after # is a note for people reading the listing. The computer skips it.'
  return 'This line is part of the surrounding instructions. Look above for the start of the sequence.'
}

export type Section = {first:number; focus:number; lines:string[]}
export function Listing({path,section,annotation,query,open}:{
  path:string; section:Section; annotation?:string; query:string; open?:(line:number)=>void
}) {
  const {first,focus,lines}=section
  const last=first+lines.length-1
  const [picked,pick]=useState(focus)
  const source=lines[picked-first]
  const link=`${archive.repo}/blob/${archive.commit}/${path}#L${first}-L${last}`
  return <section className="listing">
    <div className="listing-top">
      <a href={link} target="_blank" rel="noreferrer">{path.split('/')[1]} <ExternalLink size={14}/></a>
      {open && <button onClick={()=>open(picked)}><FileText size={14}/>Full file</button>}
    </div>
    <details open className="annotation-box">
      <summary>Line {picked} · In plain English</summary>
      <p>{picked===focus && annotation ? annotation : explain(source)}</p>
    </details>
    <pre tabIndex={0} aria-label={`Source lines ${first} to ${last}`}><code>{lines.map((line,i)=>
      <button key={i} data-line={first+i} className={query && normalize(line).includes(query)?'match':''} aria-pressed={first+i===picked} disabled={!line.trim()}
        onClick={()=>pick(first+i)}><span className="line-number">{first+i}</span><span className="assembly-text"><Source source={line}/></span></button>
    )}</code></pre>
  </section>
}
