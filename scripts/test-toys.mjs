import assert from 'node:assert/strict'
import { newFlight, fly, adjust } from '../src/toys/landing.ts'
import { initialOrbit, coast, geometry, burn, radius } from '../src/toys/kepler.ts'
import { executive, start } from '../src/toys/executive.ts'
import { phases } from '../src/orbits/mission.ts'
import { ids, pathFor, explanations, guideText, parts } from '../src/code/guide.ts'
import archive from '../src/data/agc/excerpts.json' with {type:'json'}
import listings from '../src/data/agc/listings.json' with {type:'json'}

for(const assist of [true,false]) {
  const f = {...newFlight(),mode:'flying',assist}
  while(f.mode==='flying' && f.elapsed<60) {
    f.pitch=f.elapsed>14 && f.elapsed<17 ? -9 : 0
    if(!assist) f.power=f.elapsed<2?80:45
    fly(f,1/120)
  }
  assert.equal(f.mode,'landed')
  assert.ok(f.score>500 && f.score<=1000 && f.fuel>0 && f.fuel<100)
}
const fall={...newFlight(),mode:'flying',fuel:0}
adjust(fall,'pitch',90)
assert.equal(fall.pitch,45)
for(let i=0;i<1200;i++) fly(fall,1/120)
assert.equal(fall.mode,'crash')
assert.equal(fall.power,0)
assert.equal(fall.height,0)
const o=initialOrbit(), initial=geometry(o)
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-6,`${actual} ≠ ${expected}`)
near(initial.peri,radius+100)
near(initial.apo,radius+320)
near(Math.abs(coast(o,initial.period/2).angle),Math.PI)
near(coast(o,initial.period).angle,0)
const pdi=burn(o,'Retrograde',19,'Apoapsis')
near(geometry(pdi).apo,initial.apo)
assert.ok(Math.abs(geometry(pdi).peri-radius-15)<2)
assert.equal(pdi.budget,981)
for(let amount=1;amount<=1000;amount++) assert.equal(burn(o,'Prograde',amount,'Here').budget,1000-amount)
const circle=geometry(burn(o,'Retrograde',45,'Periapsis'))
assert.ok(circle.apo-circle.peri<5)
assert.equal(geometry(burn(o,'Prograde',632,'Here')).escape,true)
assert.equal(geometry(burn(o,'Retrograde',100,'Here')).impact,true)
const inward=burn(o,'Radial in',20,'Here')
const outward=burn(o,'Radial out',20,'Here')
near(inward.e,outward.e)
assert.ok(inward.angle<0 && outward.angle>0)
near(inward.omega+inward.angle,o.omega)
near(geometry(burn(inward,'Radial out',20,'Here')).apo,initial.apo)
for(const [job,limit,code] of [['display',6,'1202'],['compute',4,'1201']]) {
  let q=start
  for(let i=0;i<limit;i++) q=executive(q,{type:'add',job})
  assert.equal(q.alarm,undefined)
  const next=executive(q,{type:'add',job})
  assert.equal(next.alarm,code)
  const resumed=executive(next,{type:'restart'})
  assert.deepEqual(resumed.jobs,start.jobs)
  assert.match(resumed.recovered,/Restart complete/)
  assert.equal(executive(resumed,{type:'add',job}).recovered,undefined)
  assert.equal(executive(q,{type:'remove',job}).jobs.length,q.jobs.length-1)
}
let radar=executive(start,{type:'radar'})
for(let i=0;i<7;i++) radar=executive(radar,{type:'pulse'})
assert.equal(radar.alarm,'1202')
assert.equal(executive(radar,{type:'restart'}).slew,true)
assert.equal(Object.keys(listings).length,175)
for (const file of Object.values(listings)) {
  for (const line of file.split('\n')) {
    const {label,space,op,rest,comment}=parts(line)
    assert.equal(label+space+op+rest+comment,line)
  }
}
assert.equal(parts(' -1\t\tTS\tWAITADR').op,'TS')
assert.equal(parts('\t\t\tSURFFLAG').op,'')
assert.equal(parts('$EXECUTIVE.agc\t# pp.').label,'')
for(const phase of phases) if(phase.code) assert.ok(ids.includes(phase.code))
for(const id of ids) {
  const lines=listings[pathFor(id)].split('\n')
  const sections=archive.files[id].sections
  assert.equal(sections.length,explanations[id].length)
  for(const {first,focus,lines:excerpt} of sections) {
    assert.deepEqual(lines.slice(first-1,first-1+excerpt.length),excerpt)
    assert.ok(lines[focus-1].trim())
  }
}
assert.ok(guideText.ignition.includes('# burn, baby, burn -- master ignition routine'))
assert.ok(guideText.guidance.includes('# temporary, i hope hope hope'))
console.log(`Verified manual and assisted landings, crashes, orbital challenges, radar and both overflows, 175 files and ${ids.length} guided routines.`)
