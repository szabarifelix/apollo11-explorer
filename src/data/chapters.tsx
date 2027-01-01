import { Cpu, Keyboard, Rocket, Orbit, TriangleAlert, Flag, Waves, Satellite, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Term } from '../components/Glossary'
import type archive from './agc/excerpts.json'

export type Chapter = {
  short: string
  icon: LucideIcon
  title: string
  story: ReactNode
  stats: [string, string][]
  image: string
  caption: string
  detail: string
  tryLink: `computers?${string}` | `orbits?phase=${string}` | `toys/${string}`
  action: string
  code: keyof typeof archive.files
}

export const chapters: Chapter[] = [
  {
    short: 'Inside the AGC', icon: Cpu, title: 'Inside the AGC',
    story: <>
      <p>How do you fly to the Moon with less memory than a single photo on your phone? Meet the <Term id="AGC">Apollo Guidance Computer (AGC)</Term>, the brain of each Apollo 11 spacecraft.</p>
      <p>At the Massachusetts Institute of Technology (MIT), Margaret Hamilton led the Instrumentation Laboratory’s software engineering division. To store the team’s instructions, Raytheon workers threaded sense wires through or around tiny magnetic rings. They called it <Term id="rope">rope memory</Term>.</p>
      <p>Counting the extra bit that checked each word for errors, each computer held about 74 <Term id="KB" /> of fixed memory <span className="whitespace-nowrap">(<Term id="ROM" />)</span> and just 4 KB of working memory <span className="whitespace-nowrap">(<Term id="RAM" />)</span>.</p>
    </>,
    stats: [['Fixed memory', '74 KB'], ['Working memory', '4 KB'], ['Power', '70 W']],
    image: 'agc', caption: 'Apollo Guidance Computer · Block II',
    detail: 'Illustration of the computer with its cover off. Tray A held logic circuits and power supplies. Tray B held the memory, including six rope modules.',
    tryLink: 'computers?craft=cm', action: 'Test Columbia’s lights', code: 'self-check',
  },
  {
    short: 'The DSKY', icon: Keyboard, title: 'Talking to the Computer',
    story: <>
      <p>No mouse, no touch screen, not even an alphabet. The astronauts used a <Term id="DSKY" />, short for display and keyboard. The number under PROG told them which <Term id="program">program</Term> was running.</p>
      <p>To ask a question, they entered a <Term id="verb">verb</Term> (what to do) and a <Term id="noun">noun</Term> (what to do it to). VERB 06, NOUN 36, ENTR displayed the computer clock once. Verb 16 kept the reading up to date.</p>
      <p>The team nicknamed the software behind the panel <Term id="Pinball" />. Some actions didn’t need a noun at all. Verb 35 lit up the panel so the crew could spot a failed lamp.</p>
    </>,
    stats: [['Keypad', '19 keys'], ['Lamp test', 'Verb 35'], ['Clock', 'Noun 36']],
    image: 'clock', caption: 'DSKY · Display the computer clock',
    detail: 'Illustrative command. Enter VERB, 0, 6, NOUN, 3, 6, then ENTR. The three rows of results give hours, minutes and hundredths of a second within the minute.',
    tryLink: 'computers?craft=lm', action: 'Send a DSKY command', code: 'lm-pinball',
  },
  {
    short: 'Launch & TLI', icon: Rocket, title: 'Launch & Translunar Injection',
    story: <>
      <p>July 16, 1969. Neil Armstrong, Buzz Aldrin and Michael Collins rode the Saturn V rocket away from Florida. The rocket’s own computer steered. Inside the <Term id="CM">command module</Term> Columbia, Apollo’s computer tracked the climb with program P11.</p>
      <p>Less than twelve minutes later they were in <Term id="orbit">orbit</Term> around Earth. They had time to check the spacecraft before committing to the Moon.</p>
      <p>After a lap and a half, the rocket’s last stage fired again. That <Term id="burn">burn</Term>, called <Term id="TLI">translunar injection (TLI)</Term>, gave them enough extra speed to reach the Moon’s path.</p>
    </>,
    stats: [['Launch pad', '39A'], ['Time to orbit', '11m 49s'], ['TLI burn', '5m 47s']],
    image: 's69-39525', caption: 'Saturn V · July 16, 1969',
    detail: 'The Saturn V lifts off from Kennedy Space Center. By the time the crew left Earth orbit, only the uppermost of the three rocket stages was still attached.',
    tryLink: 'orbits?phase=tli', action: 'Trace the path out of Earth orbit', code: 'launch',
  },
  {
    short: 'Lunar Orbit', icon: Orbit, title: 'Coasting into Lunar Orbit',
    story: <>
      <p>For much of the trip, the engines were off. Gravity bent Apollo’s path while Columbia’s computer tracked position and speed for the joined command and service modules (<Term id="CSM" />). Collins used star sightings to check the navigation system.</p>
      <p>Getting to the Moon was only half the puzzle. Arrive too fast and you fly right past. On July 19, behind the Moon and out of radio contact with Earth, the crew fired the main engine against their direction of travel.</p>
      <p>This change in velocity, or <Term id="delta">delta-v</Term>, slowed Apollo into a long oval around the Moon. That’s <Term id="LOI">lunar orbit insertion (LOI)</Term>. A second, shorter burn made the orbit nearly circular.</p>
    </>,
    stats: [['First burn', '5m 58s'], ['Second burn', '17 sec'], ['Engine program', 'P40']],
    image: 'as11-44-6552', caption: 'Earthrise · From lunar orbit',
    detail: 'Earth appears over the lunar horizon as Apollo travels around the Moon. Behind the Moon, the solid rock between the crew and Earth blocked radio signals.',
    tryLink: 'orbits?phase=loi', action: 'Explore lunar orbit insertion', code: 'engine',
  },
  {
    short: 'Descent', icon: Satellite, title: 'Undocking & Powered Descent',
    story: <>
      <p>On July 20, Armstrong and Aldrin undocked Eagle, the <Term id="LM">lunar module (LM)</Term>, from Columbia. Collins stayed in orbit. A short engine burn put Eagle on a path that dipped close to the surface.</p>
      <p>About 50,000 feet up, Eagle began <Term id="descent">powered descent</Term>. First it had to lose the sideways speed that kept it in orbit. Program P63 pointed the engine forward to brake.</p>
      <p>The software that started the engine had a memorable heading, <strong>BURN, BABY, BURN</strong>. The same instructions would help start a different engine for the trip back up.</p>
    </>,
    stats: [['Descent start', '≈ 50,000 ft'], ['Braking', 'P63'], ['Crew in Eagle', '2']],
    image: 'as11-44-6581', caption: 'Eagle · Separated from Columbia',
    detail: 'Eagle in flight with landing legs extended. The lower stage carried the engine used for braking and landing. The cabin above it had a separate engine for liftoff.',
    tryLink: 'orbits?phase=pdi', action: 'Follow Eagle’s descent', code: 'ignition',
  },
  {
    short: '1202 Alarm', icon: TriangleAlert, title: '1202! The Program Alarms',
    story: <>
      <p>About five minutes into the descent, the PROG warning light came on. The crew read alarm code 1202. Out-of-step electrical signals in the <Term id="radar">rendezvous radar</Term> connection were stealing computer time. Jobs piled up faster than they could finish.</p>
      <p>The <Term id="Executive" /> put urgent jobs first. But even a good job manager needs desk space. Code 1202 meant no free slots for jobs. Code 1201 meant no spare workspace for certain calculations.</p>
      <p>Each time, the computer restarted protected tasks like steering and left less important work behind. Controllers in Houston saw that guidance was still working and told the crew to keep going.</p>
    </>,
    stats: [['1202 alarms', '4'], ['1201 alarms', '1'], ['Decision', 'Continue']],
    image: 'alarm', caption: 'Program alarm · Executive overload',
    detail: 'The PROG lamp warned of a problem. Verb 05, Noun 09 displayed the stored alarm codes. Here the first row shows 1202 with a leading zero to fill the five-digit display. This is an illustration.',
    tryLink: 'computers?craft=lm&scenario=1202', action: 'Replay the program alarms', code: 'executive',
  },
  {
    short: 'Touchdown', icon: Flag, title: 'Touchdown at Tranquility Base',
    story: <>
      <p>During program P64, Eagle tilted upright. Now Armstrong could look out and see where the computer was taking them: toward a crater surrounded by boulders.</p>
      <p>He switched to P66 and took control of Eagle’s <Term id="attitude">attitude</Term>, steering past the rocks. He chose how quickly to descend while the computer adjusted the <Term id="throttle">throttle</Term> to match.</p>
      <p>Aldrin called out their height and speed as dust flew across the surface. A probe under a landing foot touched the Moon. The crew shut down the engine. Their landing site in the Sea of Tranquility became Tranquility Base.</p>
    </>,
    stats: [['Approach', 'P64'], ['Final descent', 'P66'], ['Descent time', '12m 35s']],
    image: 'as11-40-5927', caption: 'Eagle · Tranquility Base',
    detail: 'Armstrong photographed Aldrin getting ready to unload a seismometer, an instrument that detects ground vibrations. The lower stage of Eagle would stay behind on the Moon.',
    tryLink: 'computers?craft=lm&scenario=landing', action: 'Step through the landing programs', code: 'guidance',
  },
  {
    short: 'Return Home', icon: Waves, title: 'Ascent, Rendezvous & Splashdown',
    story: <>
      <p>After the moonwalk, Armstrong and Aldrin had to catch Collins in a moving spacecraft. On July 21, program P12 helped guide the top half of Eagle off the Moon. The landing stage served as its launch pad.</p>
      <p>A <Term id="rendezvous">rendezvous</Term> meant matching Columbia’s speed as well as its position. The crews docked, moved the Moon rocks aboard Columbia and let Eagle go.</p>
      <p>One more big push, <Term id="TEI">trans-Earth injection (TEI)</Term>, sent them home. Only the command module came through Earth’s atmosphere. On July 24, three parachutes lowered the crew into the Pacific Ocean.</p>
    </>,
    stats: [['Docking', 'July 21'], ['Splashdown', 'July 24'], ['Mission time', '195h 18m 35s']],
    image: 'as11-44-6642', caption: 'Rendezvous · Eagle returns',
    detail: 'From Columbia, Collins could see the returning ascent stage and Earth in the same frame. Compare Eagle’s shape here with its shape before landing: the legs are gone.',
    tryLink: 'orbits?phase=tei', action: 'Trace the journey home', code: 'ascent',
  },
]

export const twoDigits = (number: number) => String(number).padStart(2, '0')
