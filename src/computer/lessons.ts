// Bits are displayed most significant first. Keep the check wire out of the octal value.
export type Route = 'through' | 'around'
export function bit(route: Route) { return route === 'through' ? 1 : 0 }
export function routes(word: number): Route[] {
  return Array.from({length:15}, (_, i) => word & (1 << (14-i)) ? 'through' : 'around')
}
export function encode(wires: Route[]) {
  if (wires.length !== 15) throw new RangeError('A word needs 15 data wires')
  const binary = wires.map(bit).join('')
  const parity = wires.reduce((p, wire) => p ^ bit(wire), 1)
  return { binary, parity, octal: parseInt(binary,2).toString(8).padStart(5,'0') }
}
export const challenges = [0o01202, 0o57036, 0o60400, 0o12345, 0o71326]
export const parts = {
  rope: {
    label:'Core rope', title:'Core rope memory', slot:'Tray B · B1–B6',
    text:'Six removable modules held the flight program and constants. A sense wire through a ring encoded 1. A sense wire around it encoded 0. Other wires selected the ring to read.',
    detail:'Each module had 512 magnetic rings, with 12 words per ring. That makes 6,144 words per module and 36,864 words of fixed memory in all.',
  },
  erasable: {
    label:'Erasable', title:'Erasable core memory', slot:'Tray B · B12',
    text:'Where do you keep a speed that changes every second? In 2,048 words of working memory. Here each magnetic ring holds just one bit, and current can change it.',
    detail:'Each layer has 32 rows and 64 columns. The same crossing in 16 layers gives one word, including a bit for checking errors.',
  },
  clock: {
    label:'Clock', title:'Oscillator & timer', slot:'Tray B · B7 / Tray A · A2',
    text:'The highlighted oscillator in B7 produces a steady beat at 2.048 MHz, or 2,048,000 cycles a second. Timer logic in A2 divides that frequency by two for a 1.024 MHz clock.',
    detail:'Twelve ticks make one memory cycle, about 11.72 millionths of a second. The timer tells the circuits exactly when to move a word. An instruction can take several cycles.',
  },
  logic: {
    label:'Logic', title:'Logic modules', slot:'Tray A · A1–A24',
    text:'One simple rule did most of the work. A NOR gate outputs 1 only when all three inputs are 0. Each tiny integrated circuit contained two such gates.',
    detail:'About 2,800 logic chips across 24 modules provided roughly 5,600 gates. A module could hold up to 120 chips. The cutaway shows a sample of them.',
  },
  power: {
    label:'Power', title:'Power supply', slot:'Tray A · A30–A31',
    text:'The spacecraft supplied 28 volts of direct current. Two power modules converted that to 4 volts for the logic and 14 volts for the circuits that drive memory.',
    detail:'The computer used about 70 watts in operation. Metal frames carried heat to a cooling plate on the spacecraft.',
  },
  interface: {
    label:'Interface', title:'Spacecraft interface', slot:'Tray A · A25–A29',
    text:'Five modules connected the computer to the outside world. They turned electrical signals from keys and sensors into inputs and sent commands back to equipment.',
    detail:'The display and keyboard (DSKY) was a separate panel. A key press could interrupt the program. To light an indicator, software sent a word down a numbered output channel.',
  },
  wiring: {
    label:'Wiring', title:'Interconnecting wiring', slot:'Tray A ↔ Tray B',
    text:'Plug-in modules met rows of metal posts. Machines wrapped wire tightly around the posts to connect the circuits. A protective filling held the finished wiring still.',
    detail:'About 15,000 connector pins linked the circuits. The wire wraps were on the backs of both trays. We’ve moved a few wires to the front so you can see them.',
  },
}
export type Part = keyof typeof parts
export const partIds = Object.keys(parts) as Part[]
export const views = ['hardware','read','weave','erasable','flow'] as const
export type View = typeof views[number]
// Linear fixed-memory address, not a file offset. Bank 06 is in its normal
// slot in the binary, which starts with banks 02, 03, 00, 01.
export const exampleAddress = 0o06*1024 + 0o15
export function selectRope(address:number) {
  return {
    module:1+Math.floor(address/6144),
    strand:1+Math.floor(address/512)%12,
    group:1+Math.floor(address/128)%4,
    core:address%128,
  }
}
export const readSteps = [
  {id:'address',title:'Pick a word',text:'The address selects module B2 and one of four groups of 128 rings. Our ring is number 13, counting from zero. We want its first strand, a bundle of 16 sense wires.'},
  {id:'inhibit',title:'Block the other rings',text:'The address turns on one wire in each of eight inhibit pairs. Together their currents oppose the set pulse in every other ring in the group. The red wire shows one of those paths.'},
  {id:'set',title:'Set one ring',text:'The set pulse arrives while the inhibit currents are flowing. Only the unblocked ring flips its magnetization. The blue line represents both the set and reset circuits.'},
  {id:'reset',title:'Reset the ring',text:'The inhibit currents stop. Switches connect the chosen strand to the sense amplifiers. A reset pulse in the opposite direction flips the selected ring back. Next, watch that instant again.'},
  {id:'sense',title:'Listen for a pulse',text:'As the ring resets, every sense wire through it picks up a pulse (1). A sense wire around it stays quiet (0). The amplifiers turn the selected strand’s signals into 16 bits.'},
  {id:'register',title:'Catch the word',text:'The 15 data bits enter the memory buffer, register G. It copies the top bit into two positions, shown here just once. Parity (P) goes separately to a circuit that checks for an odd total of ones.'},
] as const
export function coreSteps(write: 0 | 1) {
  return [
    {id:'select',value:0,title:'Choose a crossing',text:'Start with a cleared ring. Select a row and a column. When each carries half a switching current, only their crossing gets both halves. This is coincident-current selection.'},
    {id:'write',value:write,title:'Write a '+write,text:write
      ? 'The currents add at the center. Its magnetization flips clockwise for 1 in this view. The neighboring rings get only half a pulse and stay put.'
      : 'An inhibit wire opposes half the write current. The ring stays counterclockwise for 0 in this view. Each layer can make this choice independently.'},
    {id:'hold',value:write,title:'Switch off the current',text:'The ferrite, a magnetic ceramic, keeps its direction even with the power off. Here the direction itself stores the bit.'},
    {id:'read',value:0,title:'Read by clearing',text:write
      ? 'Reverse the row and column currents to force a 0. The ring flips back and a sense wire picks up a pulse. We just read 1 and erased it.'
      : 'Reverse the row and column currents to force a 0. The ring is already at 0, so there is no flip and no sense pulse. We read 0.'},
    {id:'restore',value:write,title:'Write it back',text:'A destructive read clears the selected word. The computer writes the bits held in G back to the same address, unless it has new data to store. Try the other value.'},
  ]
}

// Six consecutive machine words in the bundled Luminary099 rope. Example input
// has the update flag and bit 9 (PROG) set. A is shown as a 15-bit word.
const pending = 0o40400
const before = 0o77777 - pending - 1 // preceding CCS takes the negative branch
const masked = pending & 0o03777
const output = masked + 0o60000
export const instructions = [
  {line:84, code:'XCH DSPTAB +11D',word:0o57036},
  {line:85, code:'MASK LOW11',word:0o74356},
  {line:86, code:'TS DSPTAB +11D',word:0o55036},
  {line:87, code:'AD RELTAB11',word:0o64101},
  {line:88, code:'EXTEND',word:0o00006},
  {line:89, code:'WRITE OUT0',word:0o01010},
]
function stage(index:number, from:Part, to:Part, a:number, memory:number, title:string, text:string) {
  return {...instructions[index],address:'06,'+(0o2015+index).toString(8),from,to,a,memory,title,text}
}
export const flowSteps = [
  stage(0,'rope','logic',before,pending,'Fetch from the rope','Suppose Eagle needs to light the PROG warning on the display and keyboard (DSKY). The rope supplies instruction 57036 at 06,2015. Words and addresses are in octal, or base eight.'),
  stage(0,'logic','logic',before,pending,'Decode the instruction','The logic splits 57036 into XCH (exchange) and erasable address 1036. That’s DSPTAB plus 11 places. The D in +11D means that offset is decimal.'),
  stage(0,'erasable','logic',pending,before,'Swap with register A','The accumulator (A) trades 37376 for 40400 from the table. Bit 15 flags a pending update. Bit 9 requests PROG. The old value of A now sits in the table.'),
  stage(1,'rope','logic',masked,before,'Keep the lamp bits','MASK takes a bitwise AND of A and LOW11 (03777 at address 4356). Only the low 11 bits survive. The update flag disappears, leaving 00400 for PROG.'),
  stage(2,'logic','erasable',masked,masked,'Store the result','TS copies A back to address 1036. There’s no overflow here, so A stays at 00400 and the next instruction runs. The table remembers the lamp setting with the update flag clear.'),
  stage(3,'rope','logic',output,masked,'Add the destination','AD adds RELTAB11 (60000 at address 4101) to 00400 in A. The high four bits of 60400 select the DSKY’s warning lights.'),
  stage(4,'rope','logic',output,masked,'Select an extra command','EXTEND tells the decoder to use its extra instruction set just for the next word. That makes a hardware output command possible.'),
  stage(5,'logic','interface',output,masked,'Light the PROG lamp','WRITE sends 60400 from A to OUT0, channel 10 in octal. The DSKY selects relay group 12 (decimal). Bit 9, counting from 1 on the right, switches on the PROG warning lamp.'),
]
export function sourceLink(line:number, chapter:number) { return `#/code/lamp-output?chapter=${chapter}&line=${line}` }
