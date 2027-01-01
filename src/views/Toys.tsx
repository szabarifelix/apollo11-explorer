import { lazy, Suspense } from 'react'
import { ArrowLeft, CodeXml, Cpu, Keyboard, LandPlot, Orbit } from 'lucide-react'
import type { Destination } from '../components/Station'
import { chapters, twoDigits } from '../data/chapters'
import type archive from '../data/agc/excerpts.json'
import '../toys/toys.css'

const toys = [
  { id: 'lander', label: 'Lunar lander', title: 'Land the Eagle', Icon: LandPlot, View: lazy(() => import('../toys/Lander')), code: 'guidance' },
  { id: 'orbit', label: 'Orbit sandbox', title: 'Fire the engine', Icon: Orbit, View: lazy(() => import('../toys/Orbit')), code: 'engine' },
  { id: 'dsky-explorer', label: 'DSKY explorer', title: 'What does this button do?', Icon: Keyboard, View: lazy(() => import('../toys/Explorer')), code: 'lm-pinball' },
  { id: 'overload', label: 'Overload lab', title: '1202 · Executive overload', Icon: Cpu, View: lazy(() => import('../toys/Overload')), code: 'executive' },
] as const satisfies readonly { code: keyof typeof archive.files; [prop: string]: unknown }[]

export default function Toys({ item, chapter }: Destination) {
  const active = toys.find(t => t.id === item) ?? toys[item === 'alarms' ? 3 : 0]
  return <section className="wrap toy">
    <div className="toy-top">
      <a className="back" href={`#/journey/${chapter}`}><ArrowLeft size={16}/>Chapter {twoDigits(chapter)} · {chapters[chapter - 1].short}</a>
      <nav aria-label="Choose a toy">{toys.map(({ id, label, Icon }) =>
        <a key={id} href={`#/toys?toy=${id}&chapter=${chapter}`} aria-current={active.id === id ? 'page' : undefined}><Icon size={17}/>{label}</a>)}</nav>
    </div>
    <div className="toy-title">
      <div><div className="toy-caption mb-1 text-gold">Practice simulation · No flight software running</div>
        <h1>{active.title}</h1></div>
      <a href={`#/code/${active.code}?chapter=${chapter}`}><CodeXml size={18}/>See the real code</a>
    </div>
    <Suspense fallback={<p role="status">Loading simulation…</p>}><active.View chapter={chapter}/></Suspense>
  </section>
}
