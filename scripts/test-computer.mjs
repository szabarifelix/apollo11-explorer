import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bit, challenges, coreSteps, encode, exampleAddress, selectRope, flowSteps, instructions, readSteps, routes, sourceLink } from '../src/computer/lessons.ts'
import archive from '../src/data/agc/excerpts.json' with {type:'json'}
import files from '../src/data/agc/listings.json' with {type:'json'}

assert.equal(bit('through'),1)
assert.equal(bit('around'),0)
assert.deepEqual(routes(1),[...Array(14).fill('around'),'through'])
assert.deepEqual(encode(routes(0o01202)),{binary:'000001010000010',octal:'01202',parity:0})
assert.throws(()=>encode([]),RangeError)
for(let value=0;value<32768;value++) {
  const {binary,octal,parity}=encode(routes(value))
  assert.equal(binary,value.toString(2).padStart(15,'0'))
  assert.equal(octal,value.toString(8).padStart(5,'0'))
  assert.equal((binary.split('1').length-1+parity)%2,1)
}
for(const target of challenges) assert.equal(parseInt(encode(routes(target)).octal,8),target)
assert.equal(exampleAddress,0o06*1024+0o15)
assert.deepEqual(selectRope(exampleAddress),{module:2,strand:1,group:1,core:13})
let address=0
for(let module=1;module<=6;module++) for(let strand=1;strand<=12;strand++) {
  for(let group=1;group<=4;group++) for(let core=0;core<128;core++) {
    assert.deepEqual(selectRope(address++),{module,strand,group,core})
  }
}
assert.equal(address,36864)
assert.deepEqual(readSteps.map(s=>s.id),['address','inhibit','set','reset','sense','register'])
assert.deepEqual(coreSteps(1).map(s=>s.value),[0,1,1,0,1])
assert.deepEqual(coreSteps(0).map(s=>s.value),[0,0,0,0,0])

const {program,file,sections:[section]}=archive.files['lamp-output']
assert.equal(program+'/'+file,'Luminary099/T4RUPT_PROGRAM.agc')
const listing=files[program+'/'+file].split('\n')
const rope=readFileSync(new URL('../public/yaagc/Luminary099.bin',import.meta.url))
assert.equal(rope.length,36864*2)
// The binary reserves the low bit for parity. Bank 02 (4000–5777) is first.
const fixed=address=>rope.readUInt16BE(2*(address-0o4000))>>>1
assert.equal(fixed(0o4356),0o03777) // LOW11
assert.equal(fixed(0o4101),0o60000) // RELTAB11
assert.match(listing[79],/CCS\s+DSPTAB\s+\+11D/)
assert.equal(rope.readUInt16BE(2*(exampleAddress-3))>>>1,0o11036)
assert.deepEqual(instructions.map(i=>i.word),[
  0o56000+0o1036,0o70000+0o4356,0o54000+0o1036,
  0o60000+0o4101,0o00006,0o01000+0o10,
])
assert.deepEqual([...new Set(flowSteps.map(s=>s.line))],[84,85,86,87,88,89])
for(const s of flowSteps) {
  const index=s.line-84
  assert.equal(sourceLink(s.line,6),'#/code/lamp-output?chapter=6&line='+s.line)
  assert.equal(section.lines[s.line-section.first],listing[s.line-1])
  assert.equal(listing[s.line-1].trim().replace(/\s+/g,' '),s.code)
  assert.equal(s.word,instructions[index].word)
  assert.equal(s.address,['06,2015','06,2016','06,2017','06,2020','06,2021','06,2022'][index])
  // Byte offset in this reconstruction, unrelated to listing line numbers.
  assert.equal(rope.readUInt16BE(2*(exampleAddress+index))>>>1,s.word)
}
const [fetch,decode,swap,mask,store,add,extend,write]=flowSteps
assert.equal(fetch.a,0o37376) // CCS leaves the diminished absolute value.
assert.equal(fetch.memory,0o40400)
assert.equal(decode.a,fetch.a)
assert.equal(decode.memory,fetch.memory)
assert.equal(swap.a,decode.memory)
assert.equal(swap.memory,decode.a)
assert.equal(mask.a,swap.a&0o3777)
assert.equal(store.memory,mask.a)
assert.equal(store.a,0o00400)
assert.equal(add.a,store.a+0o60000)
assert.equal(extend.a,add.a)
assert.equal(extend.a,write.a)
assert.equal(write.memory,0o00400)
assert.equal(write.a,0o60400)
assert.equal(write.a>>>11,12)
assert.equal(write.a&0o3777,1<<8)
assert.equal(write.to,'interface')
console.log('Checked 32,768 data patterns, odd parity, all 36,864 rope addresses, core cycles and six Luminary instructions against source and binary.')
