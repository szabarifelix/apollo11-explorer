import { Term } from '../components/Glossary'
import { chapters } from '../data/chapters'
import { emulationInfo as info } from '../data/emulationInfo'

export default function About() {
  return <section className="wrap page py-10 sm:py-16">
    <div className="eyebrow">Apollo 11 / Field guide</div>
    <h1>About & Credits</h1>
    <div className="copy credits max-w-3xl space-y-5">
      <p>Follow the people and programs that guided Apollo 11. No account or coding experience needed. Tap a green term like <Term id="AGC" /> for a quick explanation.</p>
      <h2>{info.mode}</h2>
      <p>{info.summary}</p>
      <p>{info.limits}</p>
      <h2>Flight software & emulator</h2>
      <p>The <a href="#/code">Code Tour</a> uses excerpts from <a href="https://github.com/chrislgarry/Apollo-11/tree/d2474c779319edc653d745d397222b99431ca57f">Chris Garry’s Apollo-11 archive</a> (Public Domain Mark 1.0). The MIT Instrumentation Laboratory wrote the flight software. Paul Fjeld digitized the MIT Museum listings, arranged by Deborah Douglas. Volunteers with <a href="https://www.ibiblio.org/apollo/">Virtual AGC</a> and the archive transcribed and checked them. The explanations are ours.</p>
      <p>The <Term id="ropeImage">rope images</Term> come from <a href={info.ropes}>Virtual AGC’s flight software</a> via Michael Karl Franzl’s <a href={info.port}>webAGC</a>. We use its WebAssembly build of <a href={info.source}>yaAGC</a> by Ronald Burkey and contributors, distributed without warranty under the GNU GPL version 2 or later.</p>
      <p className="flex gap-x-6 flex-wrap"><a href="./yaagc/COPYING" download>GPL license</a><a href="./yaagc/source.tar.gz" download>Emulator source & build files</a><a href="./yaagc/worker.js" download>DSKY worker source</a></p>
      <h2>Mission references</h2>
      <p><a href="#/orbits">Moon &amp; Orbits</a> uses NASA’s event times, rounded to the nearest second. Positions, speeds, heights and guidance programs illustrate each phase. We enlarged the spacecraft and orbits and compressed the distance to the Moon. The replay runs independently of the flight computers.</p>
      <p>Program examples follow the <a href="https://www.nasa.gov/wp-content/uploads/2025/11/a11fltpln-final-reformat.pdf">Apollo 11 flight plan</a>. The landing marker uses the coordinates in NASA’s <a href="https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11a_Summary.htm">mission summary</a>. The terrain, coastlines and clouds are procedural illustrations.</p>
      <ul className="list-disc pl-5 space-y-3">
        <li>NASA: <a href="https://www.nasa.gov/missions/apollo/apollo-11/apollo-11-mission-overview/">Mission overview</a>, <a href="https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm">flight timeline</a>, <a href="https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.summary.html">Lunar Surface Journal</a> and <a href="https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf">mission report</a>.</li>
        <li>NASA’s <a href="https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.1201-pa.html">program alarm analysis</a> and <a href="https://www.nasa.gov/image-article/apollo-era-hero-john-jack-garman-dies/">account of Jack Garman’s role</a> explain the call to continue. Landing display formats follow <a href="https://github.com/chrislgarry/Apollo-11/blob/d2474c779319edc653d745d397222b99431ca57f/Luminary099/ASSEMBLY_AND_OPERATION_INFORMATION.agc">Luminary’s noun tables</a>.</li>
        <li>NASA: <a href="https://science.nasa.gov/people/margaret-hamilton/">Margaret Hamilton</a> and <a href="https://www.nasa.gov/wp-content/uploads/static/history/computers/Ch2-5.html">computer hardware</a>. Storage totals count two bytes per word, including the error-checking bit.</li>
        <li>MIT: <a href="https://www.ibiblio.org/apollo/Documents/R-700.pdf">Apollo guidance and navigation report</a>. Virtual AGC: <a href="https://www.ibiblio.org/apollo/developer.html">keyboard and display signals</a>.</li>
      </ul>
      <h2>Illustrations & photographs</h2>
      <p>The panoramic banner and computer drawing are AI-generated illustrations, not photographs or engineering schematics. The drawing is based on the <a href="https://www.ibiblio.org/apollo/Documents/agcis_30_block_ii_agc.pdf">Block II computer study guide</a>.</p>
      <p>NASA photographs: {chapters.filter(entry => entry.image.includes('-')).map(({ image }) => <a className="mr-3 inline-block" href={`https://images.nasa.gov/details/${image}`} key={image}>{image.toUpperCase()}</a>)}</p>
      <p>The <a href="https://commons.wikimedia.org/wiki/File:Apollo_11_insignia.png">Apollo 11 crew patch</a> and photographs identify the mission for educational purposes. See <a href="https://www.nasa.gov/nasa-brand-center/images-and-media/">NASA’s media guidelines</a>. This independent project is not endorsed by NASA.</p>
      <h2>Interface licenses</h2>
      <p>The orbital viewer uses <a href="./notices/three.txt">Three.js</a> under the MIT license.</p>
      <p>Fonts (SIL Open Font License): <a href="./notices/inter.txt">Inter</a>, <a href="./notices/space-grotesk.txt">Space Grotesk</a> and <a href="./notices/ibm-plex-mono.txt">IBM Plex Mono</a>. Icons: <a href="./notices/lucide-react.txt">Lucide</a>. Interface: <a href="./notices/react.txt">React</a>, <a href="./notices/react-dom.txt">React DOM</a>, <a href="./notices/scheduler.txt">Scheduler</a> and <a href="./notices/tailwindcss.txt">Tailwind CSS</a>.</p>
    </div>
  </section>
}
