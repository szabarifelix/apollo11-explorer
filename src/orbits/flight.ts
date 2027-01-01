import { T } from './mission.ts'

export const tau = Math.PI * 2
export const mix = (a: number,b: number,u: number) => a+(b-a)*u
export const fraction = (t: number,a: number,b: number) => Math.min(1,Math.max(0,(t-a)/(b-a)))
const ease = (u: number) => u*u*(3-2*u)
const earthMu = 398600, moonMu = 4903 // km³/s²
const earthRadius = 6371, moonRadius = 1737
const circular = (mu: number,r: number) => Math.sqrt(mu/r)
const parkingSpeed = circular(earthMu, earthRadius+191)
const parkingRate = parkingSpeed/(earthRadius+191)
export const orbitHeight = 111
const lunarSpeed = circular(moonMu, moonRadius+orbitHeight)
const lunarRate = lunarSpeed/(moonRadius+orbitHeight)
export const circularized = 80*3600+11*60+54
const ovalPeriod = (circularized-T.lunar)/2
const approachAngle = -.27

// Measured event times anchor a planar illustration. During the surface
// stay, fit eleven revolutions between descent and the next launch window.
export function columbiaAngle(t: number): number {
  if (t < circularized) {
    const mean = tau*(t-circularized)/ovalPeriod
    return columbiaAngle(circularized)+mean+.106*Math.sin(mean)
  }
  if (t < T.pdi) return approachAngle-.115 + (t-T.pdi)*lunarRate
  if (t < T.ascent) return mix(approachAngle-.115,11*tau+.15,fraction(t,T.pdi,T.ascent))
  return 11*tau+.15+(t-T.ascent)*lunarRate
}
export function parkingAngle(t: number) {
  const dt = Math.max(0,T.parking-t)
  return 1.42 + parkingRate*(t-T.coast + .5*dt*dt/T.parking)
}
function orbitAltitude(t: number) {
  if (t < T.lunar) return mix(161,111,fraction(t,T.loi,T.lunar))
  if (t >= circularized) return orbitHeight
  return orbitHeight+101.5*(1-Math.cos(tau*(t-T.lunar)/ovalPeriod))
}

// Approximate energy along a fixed Earth–Moon corridor. Integrate dt=ds/v
// once, then normalize flight time to the outbound and inbound durations.
const distance = 384400
function transferSpeed(x: number) {
  const earth = (1-x)*191+x*(distance-earthRadius-moonRadius-111)
  const moon = distance-earthRadius-moonRadius-earth
  return Math.sqrt(2*earthMu/(earthRadius+earth)+2*moonMu/(moonRadius+moon)-1.93)
}
const steps = 4096
const elapsed = [0]
for (let i=1;i<=steps;i++) elapsed.push(elapsed[i-1]+1/transferSpeed((i-.5)/steps))
function transferProgress(u: number) {
  const time = u*elapsed[steps]
  let lo=0, hi=steps
  while (hi-lo>1) {
    const mid = (hi+lo)>>1
    if (elapsed[mid]<time) lo=mid
    else hi=mid
  }
  return (lo+fraction(time,elapsed[lo],elapsed[hi]))/steps
}

export function eagleState(t: number) {
  if (t<T.pdi) {
    const u = fraction(t,T.doi,T.pdi)
    const drop = (1-Math.cos(Math.PI*u))/2
    const lead = .035*ease(fraction(t,T.undocking,T.doi))+.08*drop
    return { angle: columbiaAngle(t)+lead, altitude: mix(111,15.24,drop), velocity: mix(lunarSpeed,1.68,drop) }
  }
  if (t<T.p64) {
    const u = fraction(t,T.pdi,T.p64)
    return { angle: mix(approachAngle,-.006,1-(1-u)**1.85), altitude: mix(15.24,2.13,ease(u)), velocity: mix(1.68,.16,u) }
  }
  if (t<T.p66) {
    const u = fraction(t,T.p64,T.p66)
    return { angle: mix(-.006,-.00055,1-(1-u)**1.6), altitude: mix(2.13,.168,1-(1-u)**1.5), velocity: mix(.16,.016,u) }
  }
  if (t<T.ascent) {
    const u = fraction(t,T.p66,T.touchdown)
    return { angle: -.00055*(1-u)**2, altitude: .168*(1-u)**1.6, velocity: .016*(1-u)**1.4 }
  }
  if (t<T.rendezvous) {
    const u = fraction(t,T.ascent,T.rendezvous)
    return { angle: .205*u*u, altitude: 17*ease(u), velocity: 1.69*u }
  }
  const u = fraction(t,T.rendezvous,T.docking)
  const lag = columbiaAngle(T.rendezvous)-11*tau-.205
  const altitude = mix(17,111,ease(u))
  return { angle: columbiaAngle(t)-11*tau-lag*(1-u)**1.5, altitude, velocity: mix(1.69,lunarSpeed,u) }
}

export function flight(t: number) {
  const lm = t>=T.undocking && t<T.docking
  const outbound = t>=T.coast && t<T.loi
  const inbound = t>=T.return && t<T.entry
  const transfer = outbound || inbound
  const x = transfer ? transferProgress(outbound ? fraction(t,T.coast,T.loi) : 1-fraction(t,T.return,T.entry)) : 0
  const moon = transfer ? x>.84 : t>=T.loi && t<T.return
  let altitude: number, velocity: number
  if (transfer) {
    const earth = inbound ? 122 : 191
    const lunar = inbound ? orbitHeight : 161
    const span = distance-earthRadius-moonRadius-earth-lunar
    altitude = moon ? lunar+(1-x)*span : earth+x*span
    velocity = transferSpeed(x)
  } else if (t<T.coast) {
    const climb = fraction(t,0,T.parking)
    altitude = 191*ease(climb)
    velocity = mix(parkingSpeed*climb,transferSpeed(0),fraction(t,T.tli,T.coast))
  } else if (t>=T.entry) {
    const u = fraction(t,T.entry,T.chutes)
    const v = fraction(t,T.chutes,T.splashdown)
    altitude = 114.5*(1-u)**2+7.5*(1-v)
    velocity = (transferSpeed(0)-.1)*(1-u)**3+.1*(1-v)**6+.0085*(1-v**50)
  } else if (lm) {
    const eagle = eagleState(t)
    altitude = eagle.altitude
    velocity = eagle.velocity
  } else {
    altitude = orbitAltitude(t)
    const radius = moonRadius+altitude
    const speed = t<circularized ? Math.sqrt(moonMu*(2/radius-1/(moonRadius+212.5))) : lunarSpeed
    velocity = mix(transferSpeed(1),speed,fraction(t,T.loi,T.lunar))
    if (t>=T.tei) velocity = mix(speed,transferSpeed(1),fraction(t,T.tei,T.return))
  }
  return { t, lm, transfer, inbound, x, moon, altitude, velocity }
}
