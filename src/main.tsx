import { lazy, StrictMode, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, CodeXml, Cpu, Gamepad2, Info, Menu, Orbit, Route, X } from 'lucide-react'
import { Glossary } from './components/Glossary'
import { chapters } from './data/chapters'
import Journey from './views/Journey'
import './styles.css'

const Computers = lazy(() => import('./views/Computers'))
const Orbits = lazy(() => import('./views/Orbits'))
const Toys = lazy(() => import('./views/Toys'))
const CodeTour = lazy(() => import('./views/CodeTour'))
const About = lazy(() => import('./views/About'))

const pages = [
  ['journey', 'Journey', Route], ['computers', 'Computers', Cpu], ['orbits', 'Moon & Orbits', Orbit],
  ['toys', 'Toys', Gamepad2], ['code', 'Code Tour', CodeXml], ['about', 'About & Credits', Info],
] as const

function readRoute() {
  const [path, search] = location.hash.slice(2).split('?')
  const [page, item] = path.split('/')
  const section = pages.find(([id]) => id === page)?.[0] ?? 'journey'
  const params = new URLSearchParams(search)
  const phase = params.get('phase')?.toLowerCase()
  const chapter = Number(section === 'journey' ? item : params.get('chapter'))
  const craft = params.get('craft')?.toLowerCase()
  const scenario = params.get('scenario')?.toLowerCase() ?? ''
  const selected = section === 'orbits' ? phase : section === 'toys' ? params.get('toy')?.toLowerCase() : undefined
  return { section, line: Number(params.get('line')), item: selected || item || '', craft, scenario, chapter: chapters[chapter - 1] ? chapter : 1 }
}

function App() {
  const [route, setRoute] = useState(readRoute)
  const [menu, setMenu] = useState(false)
  const [glossary, setGlossary] = useState(false)
  const { section, item, chapter } = route
  useEffect(() => {
    function navigate() {
      const next = readRoute()
      setRoute(next)
      setMenu(false)
      setGlossary(false)
      if (next.section !== 'journey' || !next.item) window.scrollTo(0, 0)
    }
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') setMenu(false) }
    window.addEventListener('hashchange', navigate)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('keydown', escape)
    }
  }, [])
  useEffect(() => {
    document.title = section === 'journey' ? 'Apollo 11: Inside the Guidance Computers' : `${pages.find(([id]) => id === section)?.[1]} · Apollo 11`
    if (section === 'journey' && item) document.getElementById('chapters')?.scrollIntoView({ block: 'start' })
  }, [section, item, chapter])

  return <>
    <header className="masthead">
      <div className="wrap flex items-center justify-between gap-5">
        <a className="brand flex items-center gap-3" href="#/journey" onClick={() => { setMenu(false); window.scrollTo(0, 0) }}>
          <img src="./images/patch.webp" width="46" height="46" alt="" />
          <span>APOLLO <b>11</b></span>
        </a>
        <nav id="navigation" aria-label="Main" className={`main-nav ${menu ? 'open' : ''}`}>
          {pages.map(([id, label, Icon]) => <a key={id} href={id === 'journey' ? (section === 'journey' ? '#/journey' : `#/journey/${chapter}`) : `#/${id}?chapter=${chapter}`}
            onClick={() => setMenu(false)} aria-current={section === id ? 'page' : undefined}><Icon size={18} />{label}</a>)}
        </nav>
        <div className="flex items-center gap-3">
          <button className="glossary-btn" onClick={() => { setMenu(false); setGlossary(true) }}><BookOpen size={17} /> Glossary</button>
          <button className="icon-button menu-button" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} aria-controls="navigation" onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
        </div>
      </div>
    </header>
    {menu && <button className="mobile-cover" aria-label="Dismiss menu" onClick={() => setMenu(false)} />}
    <main>
      <Suspense fallback={<div className="wrap py-20 eyebrow" role="status">Loading…</div>}>
        {section === 'journey' && <Journey number={chapter} />}
        {section === 'computers' && <Computers key={[item, route.craft, route.scenario, chapter].join('/')} {...route} />}
        {section === 'orbits' && <Orbits key={item} item={item} chapter={chapter} />}
        {section === 'toys' && <Toys key={item} item={item} chapter={chapter} />}
        {section === 'code' && <CodeTour item={item} chapter={chapter} line={route.line} />}
        {section === 'about' && <About />}
      </Suspense>
    </main>
    {glossary && <Glossary close={() => setGlossary(false)} />}
  </>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
