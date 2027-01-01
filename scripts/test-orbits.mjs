import assert from 'node:assert/strict'
import { flight, eagleState, columbiaAngle, tau } from '../src/orbits/flight.ts'
import { phases, milestones, phaseAt, T, startTime, scrubPosition, scrubTime, clock } from '../src/orbits/mission.ts'
import { phases as lessons, events } from '../src/computers/descent.ts'

assert.equal(clock(T.splashdown),'195:18:35')
assert.equal(startTime('descent'),T.pdi)
assert.equal(startTime('landing'),T.touchdown)
assert.equal(startTime('missing'),T.pdi)
for (const [i,p] of phases.entries()) {
  if (i) assert.ok(p.time>phases[i-1].time)
  assert.equal(phaseAt(p.time),p)
  assert.equal(startTime(p.id),p.time)
}
for (const [i,p] of milestones.entries()) {
  assert.equal(scrubTime(i),p.time)
  assert.equal(scrubPosition(p.time),i)
}
for (let t=0;t<=T.splashdown;t+=5) {
  const {altitude,velocity,x} = flight(t)
  assert.ok(Number.isFinite(altitude) && altitude>=0)
  assert.ok(velocity>=0 && velocity<12)
  assert.ok(x>=0 && x<=1)
  assert.ok(Math.abs(scrubTime(scrubPosition(t))-t)<1e-6)
}
assert.equal(flight(T.launch).altitude,0)
assert.equal(flight(T.parking).altitude,191)
assert.ok(flight(T.coast).velocity>flight(T.tli).velocity)
assert.ok(flight(T.lunar).velocity<flight(T.loi).velocity)
assert.deepEqual([T.pdi, T.p64, T.p66].map(t=>phaseAt(t).program),['P63','P64','P66'])
assert.deepEqual(lessons.map(p=>p.time),[T.pdi,T.p64,T.p66].map(clock))
assert.equal(clock(T.alarm),events[0].time)
assert.ok(phases.filter(p=>p.program==='P00').every(p=>p.task==='Idle'))
for(let t=T.doi;t<T.ascent;t++) {
  assert.ok(eagleState(t+1).altitude<=eagleState(t).altitude)
}
for(let t=T.ascent;t<T.docking;t++) {
  assert.ok(eagleState(t+1).altitude>=eagleState(t).altitude)
}
assert.equal(eagleState(T.touchdown).velocity,0)
assert.equal(eagleState(T.ascent).altitude,0)
assert.equal(eagleState(T.undocking).angle,columbiaAngle(T.undocking))
assert.ok(Math.abs(eagleState(T.docking).angle + 11*tau-columbiaAngle(T.docking))<1e-8)
assert.equal(eagleState(T.docking).altitude,flight(T.docking).altitude)
assert.equal(eagleState(T.docking).velocity,flight(T.docking).velocity)
assert.equal(flight(T.splashdown).velocity,0)
assert.equal(flight(T.splashdown).altitude,0)
console.log('Verified '+phases.length+' phases, '+milestones.length+' milestones, timeline inversion, flight ranges and rendezvous.')
