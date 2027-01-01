import type { Panel } from './panel'

// Mission elapsed times from NASA SP-4029. Flight readings and resource
// occupancy are illustrative snapshots, never fed to the processor.
export const phases = [
  { prog: '63', time: '102:33:05', name: 'Braking', code: 'braking', altitude: 50000, down: 0, speed: 5500, fuel: 100 },
  { prog: '64', time: '102:41:32', name: 'Approach', code: 'approach', altitude: 7000, down: 120, speed: 500, fuel: 22 },
  { prog: '66', time: '102:43:22', name: 'Terminal descent', code: 'guidance', altitude: 550, down: 18, speed: 50, fuel: 9 },
]
export const events = [
  { time: '102:38:22', jobs: 8, math: 3 },
  { time: '102:39:02', jobs: 8, math: 4 },
  { time: '102:42:18', jobs: 6, math: 5 },
  { time: '102:42:43', jobs: 8, math: 4 },
  { time: '102:42:58', jobs: 8, math: 3 },
]
export const capacity = { jobs: 8, math: 5 }
const protectedLoad = { jobs: 2, math: 1 }

type Load = typeof protectedLoad
export function overflow(load: Load) {
  if (load.math >= capacity.math) return '1201'
  if (load.jobs >= capacity.jobs) return '1202'
}

export type Lesson = {
  phase: number
  event: number
  load: Load
  recovered: boolean
}

export type Action = { type: 'phase' | 'trigger'; index: number } | { type: 'recover' }

export function descent(state: Lesson, action: Action): Lesson {
  if (action.type === 'recover') return { ...state, load: protectedLoad, recovered: true }
  if (action.type === 'phase') return { phase: action.index, event: -1, load: protectedLoad, recovered: false }
  const load = events[action.index]
  const phase = load.time >= phases[1].time ? 1 : 0
  return { phase, event: action.index, load, recovered: false }
}

export function startLesson(scenario: string) {
  const phase = Math.max(0, phases.findIndex(p => 'p' + p.prog === scenario))
  const initial = { phase, event: -1, load: protectedLoad, recovered: false }
  const index = events.findIndex(load => overflow(load) === scenario)
  return index < 0 ? initial : descent(initial, { type: 'trigger', index })
}

function signed(value: number) {
  return (value < 0 ? '-' : '+') + Math.abs(value).toString().padStart(5, '0')
}

export function display(state: Lesson): Panel {
  const { prog, speed, down, altitude } = phases[state.phase]
  const alarm = overflow(state.load)
  if (alarm) return {
    mode: 'guided', prog, verb: '05', noun: '09',
    registers: [' 0' + alarm, ' 00000', ' 00000'], lit: ['PROG', 'COMP ACTY'],
  }
  // Luminary noun formats S (tenths of ft/s), PP (two integers), RR (ft).
  return {
    mode: 'guided', prog, verb: '06', noun: prog === '66' ? '60' : prog,
    registers: [prog === '64' ? '+90 45' : signed(speed * 10), signed(-down * 10), signed(altitude)],
    lit: ['COMP ACTY'],
  }
}
