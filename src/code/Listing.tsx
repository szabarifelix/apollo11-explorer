import { useLayoutEffect, useRef, useState } from 'react'
import { ExternalLink, FileText } from 'lucide-react'
import archive from '../data/agc/excerpts.json' with {type:'json'}
import { normalize, parts } from './guide'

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
  ADRES:'Supply the address of the named item for the surrounding code.',
  '2CADR':'Use two memory words to locate the target, including its memory bank.',
  'EBANK=':'Tell the assembler which section of erasable memory will be selected.',
  EQUALS:'Give another name to an existing value or location.',
  '=':'Give a name to a value or location.',
  MM:'Supply the two-digit program number for the mode change.',
  VN:'Pack a verb and a noun into one word for the display routines.',
  QXCH:'Swap the return address in register Q with a memory word.',
  LXCH:'Swap the contents of register L with a memory word.',
  ZL:'Set register L to zero.',
  COM:'Flip the bits of the working number to reverse its sign.',
  RESUME:'Resume execution using the saved interruption state.',
  RAND:'Read a hardware channel and keep the bits also set in the working register.',
  WRITE:'Send the working number out on a hardware channel.',
  WOR:'Combine the working bits with the channel bits and write the result back to the channel.',
  SET:'Turn on a flag, a value that records a yes or no answer.',
  SLOAD:'Read a single word into the interpreter’s working area.',
  DLOAD:'Load a two-word number into the interpreter’s working area.',
  STORE:'Save the interpreter’s working value in memory.',
  STODL:'Store the current result, then load the next two-word number.',
  CALL:'Run another sequence of interpreted instructions, saving a way back.',
  EXIT:'Leave the interpreter and resume ordinary processor instructions.',
}
const special = /^#\s*(BURN, BABY, BURN -- MASTER IGNITION ROUTINE|TEMPORARY, I HOPE HOPE HOPE|OFF TO SEE THE WIZARD\.\.\.|\*\* CHARLEY, COME IN HERE|TRASHY LITTLE SUBROUTINES)\s*$/
function Source({source,pattern}:{source:string;pattern?:RegExp}) {
  const {label,space,op,rest,comment}=parts(source)
  const hit=pattern?.exec(source)
  function highlight(text:string,offset:number) {
    if(!hit) return text
    const start=Math.max(0,hit.index-offset), end=Math.min(text.length,hit.index+hit[0].length-offset)
    return start<end ? <>{text.slice(0,start)}<mark>{text.slice(start,end)}</mark>{text.slice(end)}</> : text
  }
  const column=label.length+space.length
  return <><span className="symbol">{highlight(label,0)}</span>{space}<span className="operation">{highlight(op,column)}</span>
    <span className={/BANK|SETLOC/.test(op)||!op?'address':''}>{highlight(rest,column+op.length)}</span>
    <span className={special.test(comment)?'historic':/^#+\s*Pages?\b/i.test(comment)?'address':'remark'}>{highlight(comment,source.length-comment.length)}</span></>
}
function explain(source:string) {
  const {label,op,rest,comment}=parts(source)
  if (rest.startsWith('$')) return 'The assembler inserts the named source file here when building the program.'
  if (!op && rest.trim()) return 'This value or location goes with an instruction on a preceding line.'
  if (Object.hasOwn(instructions,op)) return op+' · '+instructions[op]
  if (op==='COUNT'||op==='COUNT*') return 'The assembler uses this marker to keep track of how much memory a routine takes.'
  if (/^\s+[+-]/.test(label)) return 'The signed number marks a location relative to nearby instructions.'
  if (label) return label+' names this location so other lines can refer to it.'
  if (!op && comment) return 'Text after # is a note for people reading the listing. The computer skips it.'
  if (!source.trim()) return 'This blank line separates groups of instructions or notes.'
  return 'This line is part of the surrounding instructions. Look above for the start of the sequence.'
}

export type Section = {first:number; focus:number; lines:string[]}
export function Listing({path,section,annotation,query,open}:{
  path:string; section:Section; annotation?:string; query:string; open?:(line:number)=>void
}) {
  const {first,focus,lines}=section
  const last=first+lines.length-1
  const [picked,pick]=useState(focus)
  const pre=useRef<HTMLPreElement>(null)
  const pattern=query ? new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replaceAll(' ','\\s+'),'i') : undefined
  useLayoutEffect(()=>{
    const box=pre.current!
    const mark=box.querySelector('button[aria-pressed=true] mark') ?? box.querySelector('mark')
    if(!mark) { box.scrollLeft=0; return }
    // Scroll only the listing, leaving the search field and controls in place.
    const bounds=box.getBoundingClientRect(), target=mark.getBoundingClientRect()
    box.scrollLeft+=target.left-bounds.left-Math.max(12,(box.clientWidth-target.width)/2)
    box.scrollTop+=target.top-bounds.top-box.clientHeight/2
  },[query,focus])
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
    <pre ref={pre} tabIndex={0} aria-label={`Source lines ${first} to ${last}`}><code>{lines.map((line,i)=>
      <button key={i} data-line={first+i} className={query && normalize(line).includes(query)?'match':''} aria-pressed={first+i===picked} disabled={!line.trim()}
        onClick={()=>pick(first+i)}><span className="line-number">{first+i}</span><span className="assembly-text"><Source source={line} pattern={pattern}/></span></button>
    )}</code></pre>
  </section>
}
