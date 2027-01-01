export type Flight = ReturnType<typeof newFlight>
export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))
export function newFlight() {
  return { x: -34, height: 52, vx: 1.5, vy: -4, fuel: 100, pitch: 0, power: 45, rate: 1.8, assist: true,
    mode: 'ready' as 'ready' | 'flying' | 'paused' | 'landed' | 'crash', message: '', elapsed: 0, score: 0 }
}
export function checks(f: Flight) {
  return [Math.abs(f.x) <= 11, Math.abs(f.vy) <= 2, Math.abs(f.vx) <= 1.2, Math.abs(f.pitch) <= 8]
}
export function adjust(f: Flight, axis: 'pitch' | 'power', change: number) {
  if (axis === 'pitch') f.pitch = clamp(f.pitch + change, -45, 45)
  else if (f.assist) f.rate = clamp(f.rate - change / 10, .5, 6)
  else f.power = clamp(f.power + change, 0, 100)
}

// Metres, seconds, positive up and right. P66 feeds back vertical speed only.
export function fly(f: Flight, dt: number) {
  if (f.mode !== 'flying') return
  const theta = f.pitch * Math.PI / 180
  if (f.assist) f.power = clamp((1.62 - (f.vy + f.rate) * 1.35) / Math.cos(theta) / .036, 0, 100)
  if (f.fuel <= 0) f.power = 0
  f.fuel = Math.max(0, f.fuel - f.power * .048 * dt)
  f.elapsed += dt
  f.vy += (f.power * .036 * Math.cos(theta) - 1.62) * dt
  f.vx += f.power * .036 * Math.sin(theta) * dt
  f.height += f.vy * dt
  f.x += f.vx * dt
  if (Math.abs(f.x) > 102 || f.height > 64) {
    f.mode = 'crash'
    f.message = 'Outside the landing zone. Keep Eagle and the pad in view.'
  } else if (f.height <= 0) {
    f.height = 0
    const failed = checks(f).indexOf(false)
    f.mode = failed < 0 ? 'landed' : 'crash'
    f.message = ['Missed the pad. Tilt toward it, then brake with the opposite tilt.', 'Hard impact. Slow your descent before contact.',
      'Too much sideways speed. Tilt against your drift to brake.', 'A leg hit first. Level the cabin before touchdown.'][failed] ?? 'Tranquility Base · Safe touchdown'
    f.score = failed < 0 ? Math.round(500 + 2*f.fuel + 100*(1-Math.abs(f.x)/11) + 100*(1-Math.abs(f.vx)/1.2) + 100*(1-Math.abs(f.vy)/2)) : 0
  }
}
