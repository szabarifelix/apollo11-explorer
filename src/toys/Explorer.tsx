import { useCallback, useState } from 'react'
import { ArrowUpRight, Lightbulb } from 'lucide-react'
import { Dsky } from '../computers/Dsky'
import { labels } from '../computers/panel'
import '../computers/computers.css'

const monitor = 'During braking, Buzz Aldrin called up Verb 16, Noun 68. He noticed that another 1202 alarm appeared while he had this display up.'
const alignment = 'Before undocking, the crew aligned Eagle’s navigation platform with Columbia’s. The computer needed that reference to tell which way Eagle faced.'
const landing = 'During the last minutes of descent, Aldrin read height and motion to Armstrong, who was looking out the window for a safe landing site.'
const alarms = 'Eagle reported five overloads during descent. These were scheduling problems, so retyping a command would not have fixed them.'
const release = 'Aldrin’s extra 16/68 display competed with the landing program for screen time. Houston took over watching the height difference after the second alarm.'
const notes:Record<string,[string,string]> = {
  'COMP ACTY':['Computer activity. This green light showed the crew that the computer was busy processing work.', 'During landing the computer repeatedly calculated where Eagle was going and adjusted thrust, even as the alarm codes appeared.'],
  PROG:['Program alarm. The computer recorded a problem. Verb 05, Noun 09 reads the saved codes. The green PROG number on the right shows the running program.', 'About five minutes into braking, Armstrong called out a program alarm. The crew read 1202 and Houston checked that guidance was still working.'],
  'OPR ERR':['Operator error. The computer couldn’t accept an entry, such as a command with an invalid number. Press RSET to acknowledge it.',alarms],
  'GIMBAL LOCK':['The rotating frames that tracked orientation were close to lining up. Losing one direction of rotation could force the crew to realign the platform.', 'Eagle turned through 180° during braking to bring the windows upright. The crew had to keep the navigation frames within their safe range during maneuvers.'],
  'KEY REL':['Keyboard release. A program needed the display while the crew had control. The key with the same name handed it back.',release],
  RESTART:['The computer has restarted. Protected work can resume from saved points. This lamp alone does not identify the cause.', 'After each 1201 or 1202, Eagle’s software restarted essential work. Guidance recovered quickly enough for the landing to continue.'],
  'NO ATT':['No attitude reference. The computer couldn’t yet use its spinning navigation platform to tell which way the spacecraft pointed.',alignment],
  'UPLINK ACTY':['Uplink activity. Ground controllers were sending information to the computer by radio.', 'Houston sent updated position and velocity data to the spacecraft before lunar descent. This gave the computers a fresh starting point for navigation.'],
  TEMP:['The navigation platform was outside its temperature limits. Its motion sensors needed a stable temperature to stay accurate.',alignment],
  STBY:['Standby. The computer could save power by putting normal processing to sleep. Program 00, the idle program, still runs the computer.', 'On the way to the Moon, Columbia had long stretches between burns. The crew still needed its computer awake to make navigation checks using the stars.'],
  TRACKER:['Eagle’s tracking checks found a problem with radar information. The system needed reliable measurements to follow another spacecraft.', 'After lunar liftoff, Eagle used its rendezvous radar to find Columbia and close the distance for docking.'],
  ALT:['Landing radar altitude was not yet usable. Early in the descent the surface was too far away for a good height reading.', 'Aldrin reported the altitude light just before ignition. As Eagle descended, radar measurements let the crew compare actual height with the computer’s prediction.'],
  VEL:['Landing radar velocity was not yet usable. The radar measured movement relative to the ground.',landing],
  V:['Verb means action. Enter two digits to tell the computer what to do. For example, 16 continuously updates a reading.',monitor],
  N:['Noun picks the information the verb acts on. Two digits identify a particular set of numbers.',monitor],
  P:['Proceed. Give the program permission to go ahead when it pauses for a decision.', 'At the start of powered descent, the crew gave the go-ahead for ignition. Eagle’s engine came up at low thrust before throttling up.'],
  K:['Keyboard release. Give the waiting program control of the display again.',release],
  R:['Reset the warning indicators. This acknowledges an alarm without rebooting the flight computer.',alarms],
  C:['Clear a number you’re still entering so you can type it again. A number already accepted needs a new entry.', 'Before the main engine burn into lunar orbit, the crew checked the planned ignition time and velocity change. A wrong digit in those values would matter.'],
  E:['Enter. Submit the command or number you just typed so the computer can check it.',monitor],
}
const numberNote = ['Number keys build two-digit commands and longer data entries. Try VERB 1 6 NOUN 6 8 ENTR on this panel.',monitor]
const signNote = ['Choose the positive or negative sign before typing a decimal value. A sign can tell the computer which direction to go.', 'For lunar orbit insertion, Columbia had to slow down. The planned change in velocity included a direction as well as a size.']
export default function Explorer({chapter}:{chapter:number}) {
  const [selected,select] = useState('PROG')
  const [visited,visit] = useState(new Set(['PROG']))
  const [entry,write] = useState({verb:'05',noun:'09',target:'',data:' 01202',testing:false})
  const inspect = useCallback((name:string)=>{
    select(name)
    visit(prev=>new Set(prev).add(name))
  },[])
  const press = useCallback((key:string,down:boolean)=>{
    if(!down) return
    inspect(key)
    write(old=>{
      const next = {...old,testing:false}
      if(key==='V'||key==='N') {
        next.target=key==='V'?'verb':'noun'
        next[next.target as 'verb'|'noun']=''
      } else if (key==='C') {
        if(old.target==='verb'||old.target==='noun') next[old.target]=''
        else next.data=' '
      } else if (/\d/.test(key)) {
        if(old.target==='verb'||old.target==='noun') next[old.target]=(old[old.target]+key).slice(-2)
        else next.data=old.data[0]+(old.data.slice(1)+key).slice(-5)
      } else if(key==='+'||key==='-') {
        next.target='data'
        next.data=key
      } else {
        next.target=''
        if(key==='E') {
          next.testing=next.verb==='35'
          next.data=next.verb==='05' && next.noun==='09'?' 01202':' '
        }
      }
      return next
    })
  },[inspect])
  const key = selected.length===1
  const name = labels[selected] ?? selected
  const [explain,moment] = notes[selected] ?? (/\d/.test(selected)?numberNote:signNote)
  const all=entry.testing && selected==='E'
  return <div className="toy-grid explorer">
    <div className="blueprint console-stage">
      <div className="engine-line"><span>Block II · Eagle</span><span className="text-mint">{visited.size} / 32 explored</span></div>
      <Dsky disabled={false} input={press} inspect={inspect} pressed={key?selected:undefined}
        panel={{mode:'guided', prog:all?'88':'63', verb:all?'88':entry.verb.padEnd(2), noun:all?'88':entry.noun.padEnd(2),
          registers:all?Array(3).fill('+88888'):[entry.data.padEnd(6),' 00000',' 00000'],
          lit:all?Object.keys(notes).filter(k=>k.length>1):key?[]:[selected]}}/>
    </div>
    <aside className="toy-panel">
      <p>Tap a lamp or press a key on the display and keyboard (DSKY). Try both <strong>KEY REL</strong> controls.</p>
      <hr/>
      <div aria-live="polite">
        <div className="toy-caption mb-2">{key?'Keyboard · Key':'Annunciator · Signal lamp'}</div>
        <h2 className="text-gold mb-3">{name}</h2><p>{explain}</p>
        <h3 className="mt-5 mb-2 text-xl">On Apollo 11</h3><p>{moment}</p>
      </div>
      <p className="fine">The event gives mission context. Selecting a lamp here demonstrates its meaning without implying it lit during that event.</p>
      <hr/>
      <p className="fine"><Lightbulb size={15} className="inline text-gold"/> Try VERB 3 5 ENTR to light up the panel. This practice display only previews entries and lamp tests.</p>
      <a className="btn primary" href={`#/computers?craft=lm&chapter=${chapter}`}>Use the live DSKY <ArrowUpRight size={17}/></a>
    </aside>
  </div>
}
