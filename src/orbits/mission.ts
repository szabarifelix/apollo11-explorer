import type archive from '../data/agc/excerpts.json'

// NASA SP-4029, Apollo 11 timeline. Whole GET seconds, rounded to nearest.
// Programs illustrate the task at hand, not a second-by-second DSKY transcript.
function seconds(time: string) {
  return time.split(':').reduce((n, field) => 60*n + Number(field), 0)
}
export function clock(t: number) {
  return [t/3600, t/60%60, t%60].map((n,i) => String(Math.floor(n)).padStart(i ? 2 : 3,'0')).join(':')
}

function phase(id: string, start: string, label: string, title: string, chapter: number,
  program: string, task: string, text: string, code?: keyof typeof archive.files) {
  return { id, time: seconds(start), label, title, chapter, program, task, text, code }
}
export const phases = [
  phase('launch','000:00:00','Launch','Launch',3,'P11','Track launch',
    'Saturn V lifts off from Florida. The rocket steers while the guidance computer in Columbia measures the climb and the growing speed sideways.','launch'),
  phase('parking','000:11:49','Earth orbit','Earth parking orbit',3,'P00','Idle',
    'Apollo is falling around Earth fast enough to stay in orbit. The crew checks the spacecraft before committing to the Moon.','cm-idle'),
  phase('tli','002:44:16','TLI','Translunar injection',3,'P47','Monitor thrust',
    'The last stage of Saturn V fires again. This push along the direction of travel stretches Apollo’s orbit all the way to the Moon. Columbia measures the extra speed.','monitor'),
  phase('coast','002:50:03','Coast','Translunar coast',4,'P00','Idle',
    'The engine shuts down. Earth’s gravity slows Apollo as it climbs. On this coast, Collins turns Columbia around to pick up the lunar module, Eagle.','cm-idle'),
  phase('target','075:39:50','','Planning a burn · Example',4,'P30','Target a burn',
    'In this ten-minute example, the crew checks when to fire the engine and how much speed to lose. If Apollo flies past too fast, the Moon’s gravity won’t hold it in orbit.','target'),
  phase('loi','075:49:50','LOI','Lunar orbit insertion',4,'P40','Main engine',
    'Behind the Moon, out of radio contact, the crew fires Columbia’s engine against the direction of travel. Apollo slows into an oval orbit.','engine'),
  phase('lunar','075:55:48','','Lunar orbit',4,'P00','Idle',
    'Columbia and Eagle circle the Moon together. A second, shorter engine firing rounds out their orbit before Armstrong and Aldrin leave in Eagle.','cm-idle'),
  phase('undocking','100:12:00','Undock','Undocking',5,'P20','Track Columbia',
    'Armstrong and Aldrin separate Eagle from Columbia. Collins stays in orbit while the two spacecraft drift apart and the crew checks the landing gear.','tracking'),
  phase('doi','101:36:14','','Lowering the orbit',5,'P40','Descent engine',
    'Eagle fires its engine for 30 seconds. Slowing down here lowers the opposite side of its orbit, bringing it close to the lunar surface.','lm-engine'),
  phase('low','101:36:44','','Descent orbit',5,'P00','Idle',
    'Eagle coasts downhill toward the low point of its orbit. Columbia stays higher. The next engine firing must cancel almost all of Eagle’s sideways motion.','lm-idle'),
  phase('pdi','102:33:05','Descent','Powered descent',5,'P63','Braking',
    'Eagle fires its descent engine about 15 km above the Moon. Most of its speed is sideways. The computer tilts the engine to brake for landing in the Sea of Tranquility.','braking'),
  phase('alarm','102:38:22','','Program alarm 1202',6,'P63','Braking',
    'Out-of-step signals in the radar connection overload the computer. It restarts important work first, keeping Eagle on course. Houston checks the guidance and clears the crew to continue.','executive'),
  phase('p64','102:41:32','','Landing approach',7,'P64','Approach',
    'Eagle tilts upright. Armstrong can see the computer’s landing point through his window. A crater surrounded by boulders lies ahead.','approach'),
  phase('p66','102:43:22','','Final descent',7,'P66','Rate of descent',
    'Armstrong steers clear of the rocks and chooses how quickly to descend. The computer adjusts engine power to hold that rate as dust rises below Eagle.','guidance'),
  phase('touchdown','102:45:40','Touchdown','Tranquility Base',7,'P68','Confirm landing',
    'Eagle has landed in the Sea of Tranquility. The crew shuts down the engine and names the site Tranquility Base. Collins continues to orbit overhead.','touchdown'),
  phase('eva','109:07:33','','Moonwalk',7,'P00','Idle',
    'The hatch opens. Armstrong and Aldrin climb down to the surface, collect samples and set up experiments while Columbia circles the Moon.','lm-idle'),
  phase('surface','111:39:13','','On the surface',7,'P00','Idle',
    'Back inside Eagle, the astronauts secure their samples and rest. The upper half of the lander will carry them back to Columbia.','lm-idle'),
  phase('ascent','124:22:01','Ascent','Lunar ascent',8,'P12','Ascent guidance',
    'Eagle’s upper stage lifts off, leaving the landing legs behind. The computer turns the climb into a sideways sprint to reach a low orbit.','ascent'),
  phase('rendezvous','124:29:16','Rendezvous','Rendezvous',8,'P20','Track Columbia',
    'Eagle catches up in a lower, faster orbit. The astronauts use radar and short engine firings to match Columbia’s position and speed for docking.','tracking'),
  phase('docking','128:03:00','Docking','Docking',8,'P00','Idle',
    'The spacecraft join again. Armstrong and Aldrin climb back into Columbia with the Moon rocks. All three astronauts will ride home together.','cm-idle'),
  phase('jettison','130:09:31','','Eagle released',8,'P00','Idle',
    'The crew releases Eagle’s empty upper stage. Columbia makes a small push away and circles the Moon until the timing is right to head home.','cm-idle'),
  phase('tei','135:23:42','TEI','Trans-Earth injection',8,'P40','Main engine',
    'On the far side of the Moon, Columbia fires its main engine along its path. This extra speed takes the crew out of lunar orbit and toward Earth.','engine'),
  phase('return','135:26:14','','Coast to Earth',8,'P00','Idle',
    'Columbia coasts home. Earth’s gravity pulls the spacecraft faster and faster. A small course correction helps it hit the atmosphere at a safe angle.','cm-idle'),
  phase('prepare','194:49:13','','Entry preparation',8,'P61','Set entry target',
    'The service module falls away. Only Columbia’s cone-shaped crew cabin comes home. The crew checks the target in the Pacific and turns the heat shield forward.','prepare'),
  phase('entry','195:03:06','Re-entry','Atmospheric re-entry',8,'P63','Entry guidance',
    'Columbia hits the upper atmosphere at about 11 km/s. Air slows the capsule as its heat shield protects the crew. The entry programs steer by banking the capsule.','entry'),
  phase('chutes','195:12:07','','Parachute descent',8,'P67','Final entry',
    'Small parachutes stabilize Columbia. Three larger canopies then slow the capsule for its final drop into the Pacific.','final-entry'),
  phase('splashdown','195:18:35','Splashdown','Pacific splashdown',8,'—','Flight complete',
    'Columbia splashes down in the Pacific Ocean on July 24, 1969. After more than eight days in space, the crew awaits recovery by USS Hornet.'),
]
export const milestones = phases.filter(p => p.label)
export const T = Object.fromEntries(phases.map(p => [p.id, p.time]))
function phaseIndex(list: typeof phases,t: number) {
  const next = list.findIndex(p => p.time > t)
  return next < 0 ? list.length-1 : Math.max(0,next-1)
}
export function phaseAt(t: number) {
  return phases[phaseIndex(phases,t)]
}
export function startTime(item: string) {
  const aliases: Record<string,string> = {
    descent: 'pdi', p63: 'pdi', landing: 'touchdown', undock: 'undocking', dock: 'docking',
    'earth-orbit': 'parking', orbit: 'parking', 'lunar-orbit': 'lunar', reentry: 'entry',
    're-entry': 'entry', translunar: 'coast', splash: 'splashdown', '1202': 'alarm',
  }
  return phases.find(p => p.id === (aliases[item] ?? item))?.time ?? T.pdi
}

// Each leg has equal scrub space so a 12-minute descent is as easy to
// explore as the three-day coast. Playback always advances in GET seconds.
export function scrubPosition(t: number) {
  const i = phaseIndex(milestones,t)
  const next = milestones[i+1]
  return next ? i+(t-milestones[i].time)/(next.time-milestones[i].time) : i
}
export function scrubTime(value: number) {
  const i = Math.floor(value)
  const a = milestones[i].time
  return a + (value-i)*((milestones[i+1]?.time ?? a)-a)
}
