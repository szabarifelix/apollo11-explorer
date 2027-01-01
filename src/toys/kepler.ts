// Planar, prograde orbit about a spherical Moon. Distances in km and time in s.
// A burn uses the local radial and prograde tangential axes.
export const radius = 1737
const mu = 4903, tau = 2*Math.PI
export type Orbit = { e:number; p:number; omega:number; angle:number; budget:number }
export type Direction = 'Prograde' | 'Retrograde' | 'Radial in' | 'Radial out'
export type Site = 'Here' | 'Apoapsis' | 'Periapsis'
export function initialOrbit(): Orbit {
  const high = radius+320, low = radius+100
  return { e:(high-low)/(high+low), p:2*high*low/(high+low), omega:-.3, angle:0, budget:1000 }
}
export function geometry(o: Orbit) {
  const peri = o.p/(1+o.e)
  const apo = o.e<1 ? o.p/(1-o.e) : Infinity
  const a = (peri+apo)/2
  return { peri, apo, a, period:tau*Math.sqrt(a**3/mu), impact:peri<radius, escape:o.e>=1 }
}
export function coast(o: Orbit, seconds:number) {
  const { period } = geometry(o)
  if (!isFinite(period)) return o
  const k = Math.sqrt(1-o.e**2)
  const start = Math.atan2(k*Math.sin(o.angle),o.e+Math.cos(o.angle))
  const mean = (start-o.e*Math.sin(start)+tau*seconds/period)%tau
  // Bisection stays stable even just below escape speed, where Newton steps can diverge.
  let lo=mean-o.e, hi=mean+o.e
  for (let i=0;i<48;i++) {
    const mid=(lo+hi)/2
    if(mid-o.e*Math.sin(mid)<mean) lo=mid
    else hi=mid
  }
  const E=(lo+hi)/2
  return { ...o, angle:Math.atan2(k*Math.sin(E),Math.cos(E)-o.e) }
}
export function burn(o: Orbit, direction:Direction, amount:number, site:Site):Orbit {
  const angle = site==='Here' ? o.angle : site==='Apoapsis' ? Math.PI : 0
  const r = o.p/(1+o.e*Math.cos(angle))
  const scale = Math.sqrt(mu/o.p)
  let vr = scale*o.e*Math.sin(angle), vt = scale*(1+o.e*Math.cos(angle))
  const cost = Math.min(amount,o.budget)
  const dv = cost/1000
  if (direction==='Radial in' || direction==='Radial out') vr += direction==='Radial in' ? -dv : dv
  else {
    const factor = 1 + (direction==='Prograde' ? dv : -dv)/Math.hypot(vr,vt)
    vr *= factor
    vt *= factor
  }
  // h is angular momentum per unit mass. Resolve the eccentricity vector in the local frame.
  const h = r*vt
  const x = h*vt/mu-1, y = h*vr/mu
  const next = Math.atan2(y,x)
  return { e:Math.hypot(x,y), p:h*h/mu, angle:next, omega:o.omega+angle-next, budget:o.budget-cost }
}
