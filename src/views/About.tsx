import { Cpu, Download, Orbit } from 'lucide-react'
import { Term } from '../components/Glossary'
import { chapters } from '../data/chapters'
import { emulationInfo as info } from '../data/emulationInfo'

const photos = chapters.filter(entry=>entry.image.includes('-'))
const notices = [
  ['Inter','inter'],['Space Grotesk','space-grotesk'],['IBM Plex Mono','ibm-plex-mono'],
  ['Lucide','lucide-react'],['Three.js','three'],['React','react'],['React DOM','react-dom'],
  ['Scheduler','scheduler'],['Tailwind CSS','tailwindcss'],
]
export default function About({ chapter }: { chapter: number }) {
  const link = (path: string) => `#/${path}${path.includes('?') ? '&' : '?'}chapter=${chapter}`
  return <section className="wrap page py-9 sm:py-12">
    <div className="eyebrow">Apollo 11 / Field guide</div>
    <h1>About & Credits</h1>
    <p className="copy max-w-3xl">What happened inside the Apollo Guidance Computer when an astronaut pressed a key? You can send commands to the flight software here, then explore the same instructions in the original listings.</p>
    <div className="grid md:grid-cols-2 gap-5 my-8">
      <article className="rounded-xl border border-edge bg-deck p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-3 text-mint"><Cpu/><h2 className="text-2xl">Real emulation</h2></div>
        <p className="copy">In <a className="term" href={link('computers?craft=lm')}>Computers → Cheat sheet</a>, the yaAGC <Term id="emulator"/> recreates the processor using <Term id="WebAssembly"/>. Your <Term id="DSKY"/> keystrokes reach the actual 1969 programs. Their instructions drive the digits and lights.</p>
        <div className="font-mono text-sm space-y-2 border-y border-edge py-4">
          <a className="flex justify-between gap-2 hover:text-gold" href={link('computers?craft=cm')}>Columbia <span className="text-mint">Comanche055</span></a>
          <a className="flex justify-between gap-2 hover:text-gold" href={link('computers?craft=lm')}>Eagle <span className="text-mint">Luminary099</span></a>
        </div>
        <p className="text-muted leading-relaxed text-sm">Each <Term id="ropeImage">rope image</Term> is a reconstruction assembled from the recovered listings. Startup sends keys to select program 00 and display the clock. Switches use default settings. There are no connected sensors or spacecraft.</p>
      </article>
      <article className="rounded-xl border border-edge bg-deck p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-3 text-gold"><Orbit/><h2 className="text-2xl">Guided simulations</h2></div>
        <p className="copy">The <a className="term" href={link('computers?scenario=1202')}>alarm and landing lessons</a> supply example sensor readings and computer workloads at historical times. They run independently of yaAGC.</p>
        <p className="copy"><a className="term" href={link('orbits')}>Moon & Orbits</a> combines NASA’s event times with simplified flight paths. Spacecraft and orbit heights are enlarged, and the distance between Earth and the Moon is compressed.</p>
        <p className="copy"><a className="term" href={link('toys')}>Toys</a> use a two-dimensional lander, a gravity model with instantaneous burns, a practice keyboard and an illustrated job queue. The landing limits and scores are game rules.</p>
      </article>
    </div>
    <div className="copy credits space-y-5">
      <h2>Flight software & emulator</h2>
      <p>The MIT Instrumentation Laboratory wrote the flight software. Paul Fjeld digitized the MIT Museum listings with arrangements by Deborah Douglas. Volunteers at <a href="https://www.ibiblio.org/apollo/">Virtual AGC</a> and <a href="https://github.com/chrislgarry/Apollo-11/tree/d2474c779319edc653d745d397222b99431ca57f">Chris Garry’s Apollo-11 archive</a> transcribed and checked them.</p>
      <p>The <a href={link('code/ignition')}>Code Tour</a> includes the archive’s 175 assembly files for both spacecraft under its <a download={!!window.apollo} href="./notices/apollo-11.txt">Public Domain Mark 1.0</a>. The files include editorial notes from transcription. The tour’s plain-English explanations were written for this project.</p>
      <p>The executable programs come from <a href={info.ropes}>Virtual AGC</a> via Michael Karl Franzl’s <a href={info.port}>webAGC</a>. We use its WebAssembly build of <a href={info.source}>yaAGC</a> by Ronald S. Burkey and contributors, distributed without warranty under the GNU General Public License, version 2 or later. The Mac app uses <a href="https://github.com/electron/electron/blob/main/LICENSE">Electron</a> under the MIT license.</p>
      <div className="flex flex-wrap gap-3">
        {['COPYING','source.tar.gz','worker.js'].map((file,i)=><a key={file} className="btn text-sm" href={'./yaagc/'+file} download><Download size={16}/>{['GPL v2 · COPYING','Emulator source.tar.gz','DSKY worker.js'][i]}</a>)}
      </div>
      <h2>Inside the Computer</h2>
      <p>The <a href={link('computer')}>3D cutaway</a> shows both trays face up for inspection. In the real computer the modules faced inward, with wire wraps on the outer faces. Tray A held logic, interfaces and power supplies. Tray B held the oscillator, alarm circuits, memory and its drivers and amplifiers. The exposed components, wire paths, spacing and timing are simplified.</p>
      <ul className="list-disc pl-5 space-y-3">
        <li>MIT’s <a href="https://www.ibiblio.org/apollo/Documents/R-700.pdf">Apollo project report R-700, volume III</a> gives the approximate logic count (table 2-1) and the Block II rope design of 512 cores and 192 sense lines per module (§3.5.2). The <a href="https://www.ibiblio.org/apollo/Documents/agcis_30_block_ii_agc.pdf">Block II study guide</a> describes the trays, clock, register G, odd parity and core materials (§§30-10–11, 19, 40, 49 and 52–53).</li>
        <li><a href="https://www.ibiblio.org/apollo/yaAGC.html">Virtual AGC</a> gives dimensions from lunar module drawings and weight from the weight and balance report. We use NASA’s <a href="https://www.nasa.gov/wp-content/uploads/static/history/computers/Ch2-5.html">70 W operating figure</a> (28 V × 2.5 A). MIT’s summary table lists 55 W.</li>
        <li>Hugh Blair-Smith’s <a href="https://www.ibiblio.org/apollo/hrst/HughBlairSmithsAnnotations.html">notes on core selection</a> describe the inhibit, set and reset currents. A 1 means a <em>sense</em> wire threads the selected ring. The other wires control which ring switches.</li>
        <li>See Virtual AGC’s <a href="https://www.ibiblio.org/apollo/ElectroMechanical.html">Block II drawings</a> and <a href="https://github.com/virtualagc/virtualagc/blob/master/Rope-Module%20Dump%20Library/README.md">rope bank map</a> for module numbering. Ken Shirriff’s <a href="https://github.com/shirriff/rope-simulator">rope simulator notes</a> explain strand selection and pulse timing.</li>
        <li>MIT’s <a href="https://news.mit.edu/2019/behind-scenes-apollo-mission-0718">account of Raytheon’s workers</a>, the film <a href="https://infinite.mit.edu/video/mit-science-reporter%E2%80%94computer-apollo-1965/">Computer for Apollo</a> and the <a href="https://infinite.mit.edu/video/apollo-guidance-computer-project-mit-conference-series-part-3-11302001/">AGC project conference</a> document hand threading, tape-controlled machines and the period nickname.</li>
        <li>The example lamp request follows <a href={link('code/lamp-output?line=84')}>Luminary099 lines 84–89 in Code Tour</a>. The same instructions appear at 06,2015–06,2022 on lines 93–98 of <a href="https://www.ibiblio.org/apollo/listings/Luminary099/T4RUPT_PROGRAM.agc.html">Virtual AGC’s annotated listing</a>. See its <a href="https://www.ibiblio.org/apollo/assembly_language_manual.html">assembly manual</a> and <a href="https://www.ibiblio.org/apollo/developer.html">channel 10 relay map</a> for the operations and PROG light.</li>
      </ul>
      <h2>Mission sources</h2>
      <p>The replay rounds event times to the nearest second. Program labels illustrate each task. Speeds and distances are estimates. NASA’s <a href="https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11a_Summary.htm">mission summary</a> gives the landing coordinates. The <a href="https://www.nasa.gov/wp-content/uploads/2025/11/a11fltpln-final-reformat.pdf">flight plan</a> provides program examples.</p>
      <ul className="list-disc pl-5 space-y-3">
        <li>Follow NASA’s <a href="https://www.nasa.gov/missions/apollo/apollo-11/apollo-11-mission-overview/">mission overview</a>, <a href="https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm">timeline</a>, <a href="https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html">annotated landing transcript</a> and <a href="https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf">mission report</a>.</li>
        <li>Programmer <a href="https://www.klabs.org/history/apollo_11_alarms/eyles_2004/eyles_2004.htm">Don Eyles</a> explains Hal Laning’s Executive and the radar signals. Compare the <a href={link('code/core-sets')}>memory allocation in Luminary</a> with the <a href={link('code/executive')}>two alarm paths</a>. NASA documents <a href="https://www.nasa.gov/image-article/apollo-era-hero-john-jack-garman-dies/">Jack Garman’s role</a> in the decision to continue.</li>
        <li>Read about <a href="https://science.nasa.gov/people/margaret-hamilton/">Margaret Hamilton</a>, the <a href="https://www.nasa.gov/wp-content/uploads/static/history/computers/Ch2-5.html">computer hardware</a> and <a href="https://www.nasa.gov/wp-content/uploads/static/history/computers/Ch2-7.html">DSKY controls</a>. Storage totals count two bytes per word, including the error-checking bit.</li>
        <li>For technical details, see MIT’s <a href="https://www.ibiblio.org/apollo/Documents/R-700.pdf">guidance and navigation report</a>, <a href="https://www.ibiblio.org/apollo/developer.html">Virtual AGC’s signal guide</a> and <a href="https://github.com/chrislgarry/Apollo-11/blob/d2474c779319edc653d745d397222b99431ca57f/Luminary099/ASSEMBLY_AND_OPERATION_INFORMATION.agc">Luminary’s display formats</a>.</li>
      </ul>
      <h2>Photographs & illustrations</h2>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {photos.map(({image,caption})=><a href={`https://images.nasa.gov/details/${image}`} key={image} className="font-mono text-xs">
          <img loading="lazy" src={`./images/${image}.webp`} alt={caption} className="aspect-[1.55] object-cover rounded-lg mb-2 w-full"/>{image.toUpperCase()}</a>)}
      </div>
      <p>These NASA mission photographs are public domain in the United States. The <a href="https://commons.wikimedia.org/wiki/File:Apollo_11_insignia.png">crew patch</a> identifies the mission. NASA’s insignia and identifiers have <a href="https://www.nasa.gov/nasa-brand-center/images-and-media/">separate use guidelines</a>. This independent project has no NASA endorsement.</p>
      <p>The panoramic banner and computer drawing are AI-generated illustrations. The drawing is based on the <a href="https://www.ibiblio.org/apollo/Documents/agcis_30_block_ii_agc.pdf">Block II study guide</a>. The terrain, planets, spacecraft models and game graphics are drawn in code.</p>
      <h2>Local licenses & notices</h2>
      <p>The fonts use the SIL Open Font License 1.1. Lucide icons use ISC and MIT terms. The remaining libraries below use MIT licenses.</p>
      <div className="flex flex-wrap gap-x-6 gap-y-2">{notices.map(([name,file])=><a key={file} download={!!window.apollo} href={`./notices/${file}.txt`}>{name}</a>)}</div>
      <p className="text-sm text-muted">The Mac app includes all activities and listings for offline use. External references are optional reading.{window.apollo && ' They open in your default browser. License links save local copies.'}</p>
    </div>
  </section>
}
