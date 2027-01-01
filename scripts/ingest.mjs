import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'

const repo = 'https://github.com/chrislgarry/Apollo-11'
const commit = 'd2474c779319edc653d745d397222b99431ca57f'
const checkout = process.argv[2]
if (!checkout) throw new Error('Pass the path to a clone of ' + repo)

const files = {}
function extract(id, path, title, note, ...windows) {
  const raw = execFileSync('git', ['-C', checkout, 'show', `${commit}:${path}.agc`], { encoding: 'utf8' })
  const source = raw.split('\n')
  const sections = windows.map(([first, last, focus, match]) => {
    if (first < 1 || focus < first || focus > last || last > source.length || !source[focus - 1].includes(match)) {
      throw new Error(`Unexpected source at ${path}:${focus}`)
    }
    return { first, focus, lines: source.slice(first - 1, last) }
  })
  const [program, file] = path.split('/')
  files[id] = { program, file: file + '.agc', title, note, sections }
}

extract('self-check', 'Comanche055/AGC_BLOCK_TWO_SELF-CHECK', 'Checking memory',
  'When no urgent work needed doing, the computer could test itself. ERASCHK sets the first and last addresses to check in its erasable memory. Think of these as numbered drawers.',
  [219, 242, 234, 'ERASCHK'], [40, 52, 51, 'FIXED MEMORY'])
extract('pinball', 'Comanche055/PINBALL_GAME_BUTTONS_AND_LIGHTS', 'The VERB and NOUN keys',
  'The VERB key clears the old action number. NOUN does the same for the data number. Both use the same instructions at NVCOM to get the display ready for typing.',
  [603, 619, 603, 'VERB'], [46, 54, 47, 'VERB AND NOUN'], [972, 979, 976, 'VB35 TEST LIGHTS'])
extract('launch', 'Comanche055/P11', 'P11 · Monitoring launch',
  'P11 watches the climb from inside Columbia. Notice how early the team prepared for a computer restart: REP11 marks where to resume. The Saturn V had its own guidance system.',
  [158, 177, 162, 'DIRECT RESTARTS'], [46, 61, 52, 'LIFTOFF'])
extract('engine', 'Comanche055/P40-P47', 'P40 · Firing the main engine',
  'Columbia uses the engine on its service module to change course. P40 sets up the engine force and saves the planned moment of ignition (TIG) before checking the navigation system.',
  [44, 64, 60, 'TIME OF IGNITION'])
extract('ignition', 'Luminary099/BURN_BABY_BURN--MASTER_IGNITION_ROUTINE', 'Burn, baby, burn',
  'Several programs, including P63 for landing and P12 for liftoff, share this ignition sequence. BURNBABY starts by marking a safe restart point, then clears an old velocity total.',
  [45, 56, 45, 'BURN, BABY, BURN'], [156, 171, 159, 'BURNBABY'])
extract('executive', 'Luminary099/EXECUTIVE', 'The 1202 and 1201 alarms',
  'The Executive searches for a free job slot (a core set). If it runs out, it calls BAILOUT1 with 1202. Running out of extra math workspaces (VAC areas) instead gives 1201.',
  [192, 208, 208, '1202'], [137, 149, 147, '1201'])
extract('approach', 'Luminary099/LUNAR_LANDING_GUIDANCE_EQUATIONS', 'P64 · Finding the landing point',
  'STARTP64 changes the program number to 64. Farther down, P64DISPS checks how much time is left to move the target. V06N64 shows the crew where to look through the window.',
  [260, 268, 260, 'STARTP64'], [856, 874, 865, 'V06N64'])
extract('guidance', 'Luminary099/LUNAR_LANDING_GUIDANCE_EQUATIONS', 'P66 · Taking the controls',
  'If the astronaut clicks the rate-of-descent switch, the computer branches to STARTP66. Farther up the listing, a programmer left a very human note beside a call to STOPRATE.',
  [200, 214, 208, 'STARTP66'], [174, 185, 179, 'TEMPORARY, I HOPE HOPE HOPE'])
extract('ascent', 'Luminary099/P12', 'P12 · Leaving the Moon',
  'Before liftoff, Eagle checks its motion sensors (the IMU) and prepares the small rockets that move it sideways. P12LM is the starting point for the ascent program.',
  [33, 53, 35, 'P12LM'])
extract('braking', 'Luminary099/THE_LUNAR_LANDING', 'P63 · Braking',
  'P63 picks the settings for the descent engine. The later jump to BURNBABY puts the shared ignition routine in charge.',
  [34, 52, 40, 'P63LM'], [249, 259, 255, 'BURNBABY'])
extract('abort', 'Luminary099/ALARM_AND_ABORT', 'Responding to overload',
  'This is where BAILOUT1, called by the Executive, saves the address of the alarm and passes control to the failure checks. A computer restart did not automatically mean abandoning the landing.',
  [189, 200, 189, 'BAILOUT1'])
extract('cm-abort', 'Comanche055/ALARM_AND_ABORT', 'Columbia’s alarm handler',
  'Columbia has its own BAILOUT routine. Look for ALMCADR, where the computer keeps track of where the alarm came from.', [141, 160, 143, 'BAILOUT'])
extract('cm-executive', 'Comanche055/EXECUTIVE', 'Columbia’s job scheduler',
  'Just like Eagle, Columbia can run out of places to keep track of jobs. Here the same number, 1202, follows a call to BAILOUT.', [191, 205, 205, '1202'], [139, 149, 146, '1201'])
extract('lm-pinball', 'Luminary099/PINBALL_GAME_BUTTONS_AND_LIGHTS', 'Eagle’s keyboard',
  'The two spacecraft shared a keyboard language. Compare this with Columbia’s code: both use VERBREG and NOUNREG as storage for the crew’s entries.', [658, 674, 671, 'NOUN'])
for (const [prefix, program, ship, start] of [['lm', 'Luminary099', 'Eagle', 129], ['cm', 'Comanche055', 'Columbia', 138]]) {
  extract(`${prefix}-waitlist`, `${program}/WAITLIST`, `${ship}’s timer queue`,
    'WAITLIST works like a set of alarm clocks. The caller supplies a delay in hundredths of a second and the address of a short task to run when time is up.',
    [start, start + 13, start, 'WAITLIST'])
}
mkdirSync('src/data/agc', { recursive: true })
writeFileSync('src/data/agc/excerpts.json', JSON.stringify({ repo, commit, files }, null, 2) + '\n')
