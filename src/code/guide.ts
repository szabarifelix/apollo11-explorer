import archive from '../data/agc/excerpts.json' with {type:'json'}

export type Id = keyof typeof archive.files
export const ids = Object.keys(archive.files) as Id[]
export const explanations: Record<Id, string[]> = {
  'self-check': ['CA picks up the number one. TS puts it in SKEEP2, a temporary storage location. Below, SKEEP7 and SKEEP3 mark the ends of the test range.', 'Option 5 chooses fixed memory. That is where the permanent flight instructions live. The list also includes tests for memory the program can change.'],
  pinball: ['CAF ZERO gets a zero ready. TS VERBREG saves it over the old verb. The jump to 2BLANK makes room for the new digits.', 'This comment lays out the grammar of a command. Both the action and the thing it acts on fit in two digits.', 'This table pairs Verb 35 with the address of VBTSTLTS. That is how the computer finds the lamp test.'],
  launch: ['DCA reads two words of restart information. DXCH puts them in the restart table so the computer can find REP11 after an interruption.', 'The launch signal starts the mission clock at zero. That gives the crew and software the same starting point for timing events.'],
  engine: ['STORE puts the planned ignition time in NOMTIG. Keeping the original lets other calculations refer back to the plan.'],
  ignition: ['The title starts with #, so it is a message for people. The lines below list the flight programs that share this engine sequence.', 'TC calls PHASCHNG to set up a restart point. Then the two TS instructions clear both halves of the old speed-change total.'],
  executive: ['NEXTCORE steps through the slots. If the search ends without a free one, TC calls BAILOUT1. The next word supplies 1202 in octal, the computer’s base-eight number system.', 'CCS checks each math workspace. A free one sends the computer to VACFOUND. If even number five is occupied, the alarm handler reads 1201.'],
  approach: ['TC calls the mode-changing routine NEWMODEX. The next line gives it the number 64 to put in the program window.', 'CAF picks up the code for Verb 06, Noun 64. One reading helps the crew locate the predicted touchdown point through the window.'],
  guidance: ['TCF jumps straight to STARTP66. From then on the pilot chooses the descent rate and the computer adjusts thrust.', 'BANKCALL reaches code in a different section of memory. CADR gives it the address of STOPRATE. The repeated aside survived in the listing.'],
  ascent: ['PHASCHNG sets a restart point for liftoff. A few lines later R02 checks the instrument that senses motion before the climb.'],
  braking: ['P63LM sets up a safe place to resume. The following instructions tell the shared engine code which landing settings to use.', 'POSTJUMP transfers control to the address on the next line, BURNBABY. Above it, the computer checks that the landing radar antenna is in position.'],
  abort: ['INHINT briefly blocks interruptions. DXCH saves a pair of values at ALMCADR so the computer can trace the fault before checking what to do.'],
  'cm-abort': ['Q holds the return address. CA reads it and TS saves it in ALMCADR. That points back to the alarm code supplied by the caller.'],
  'cm-executive': ['The scan has used up all the job slots. BAILOUT reads the next word, 1202, to report the reason.', 'A job that needs extra math space asks for it first. When every workspace is taken, the number after the call is 1201.'],
  'lm-pinball': ['NOUN starts by loading zero and saving it in NOUNREG. ND1 picks the first digit position, then NVCOM takes over just as it does for VERB.'],
  'lm-waitlist': ['INHINT protects the timer list from interruptions while the computer saves the delay and finds the code to run later.'],
  'cm-waitlist': ['After blocking interruptions, BZMF checks for a delay of zero or less. That sends a bad request to the error path WATLST0-.'],
  'cm-idle': ['RELDSP gives up control of the display. P00 also sets up restart information so background calculations can resume after an interruption.'],
  'lm-idle': ['TS saves the choice of downlist, the set of numbers sent to Earth by radio. The computer finishes sending the old list first.'],
  'core-sets': ['The first job takes twelve memory words, ending at PRIORITY. ERASE +83D reserves another 84 words for seven more jobs. That makes eight slots in all.'],
  monitor: ['WAITLIST schedules TIGON for later. The computer can handle other jobs until it is time to start measuring the burn.'],
  target: ['TC takes P30 to a piece of code it shares with P31. Sharing steps saved space in the small fixed memory.'],
  'lm-engine': ['CAF picks up the location of P40’s settings. TS saves it under WHICH so the ignition routine can find the right instructions.'],
  tracking: ['LUNSFCHK checks whether Eagle is on the Moon. The next two lines give different paths for surface operations and flight.'],
  touchdown: ['SURFFLAG is a yes-or-no value. Turning it on tells other routines to treat Eagle as sitting on the Moon.'],
  prepare: ['V06N61 selects a display of the planned splashdown latitude and longitude and which way the crew will face during entry.'],
  entry: ['V06N64 selects a readout of acceleration, speed and distance to splashdown. TS saves that choice for the display code.'],
  'lamp-output': ['The display table holds the lamp settings. MASK keeps the low eleven bits. After saving them, AD adds the relay number and WRITE sends the word to the display and keyboard.'],
  'final-entry': ['V16N67 asks for a changing readout. The crew can follow the distance left to go, latitude and longitude.'],
}

export const categories = ['Guidance','Executive & Alarms','DSKY & Pinball','Ignition','Navigation','Memory & Systems']
export function category(file:string) {
  if (/EXECUTIVE|ALARM|RESTART|WAITLIST|INTERRUPT|PHASE_TABLE/.test(file)) return categories[1]
  if (/T4RUPT|PINBALL|DISPLAY|KEYRUPT|VERBS/.test(file)) return categories[2]
  if (/BURN_BABY|P40-P47|THROTTLE/.test(file)) return categories[3]
  if (/GUIDANCE|LANDING|^P\d|AUTOPILOT|MANEUVER|STEERING|REENTRY|DAP|ENTRY/.test(file)) return categories[0]
  if (/ORBIT|IMU|RADAR|ALIGN|GYRO|TRACK|KALMAN|STAR|GIMBAL|LAMBERT|GEOMETRY|LATITUDE|MEASUREMENT|EPHEMERIDES/.test(file)) return categories[4]
  return categories[5]
}
export const guideCategory = (id:Id) => id==='core-sets' ? categories[1] : id==='monitor' ? categories[0] : category(archive.files[id].file)
export const normalize = (s:string) => s.toLowerCase().replace(/\s+/g,' ').trim()
// Keep every character of the transcription, including the tabs. In these
// listings a relative location may be indented, and interpreter arguments
// can occupy the operand column on their own line.
export function parts(source:string) {
  const pos=source.indexOf('#')
  const comment=pos<0?'':source.slice(pos)
  const code=pos<0?source:source.slice(0,pos)
  if (/^\$/.test(code) || /^\t{3}/.test(code)) return {label:'',space:'',op:'',rest:code,comment}
  const [,label,space,op,rest]=code.match(/^(\s+[+-]\d+(?=\s+\S)|\S*)(\s*)(\S*)(.*)$/)!
  return {label,space,op,rest,comment}
}
export const pathFor = (id:Id) => archive.files[id].program+'/'+archive.files[id].file
export const guideText = Object.fromEntries(ids.map(id=>{
  const r = archive.files[id]
  return [id,normalize([pathFor(id),r.title,r.note,...explanations[id],...r.sections.flatMap(s=>s.lines)].join('\n'))]
}))
