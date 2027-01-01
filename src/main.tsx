import { Component, lazy, startTransition, StrictMode, Suspense, useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, Box, CodeXml, Cpu, Gamepad2, Info, Menu, Orbit, Route, X } from 'lucide-react'
import { Glossary } from './components/Glossary'
import { chapters } from './data/chapters'
import Journey from './views/Journey'
import './styles.css'

const Computers = lazy(() => import('./views/Computers'))
const Computer = lazy(() => import('./views/Computer'))
const Orbits = lazy(() => import('./views/Orbits'))
const Toys = lazy(() => import('./views/Toys'))
const CodeTour = lazy(() => import('./views/CodeTour'))
const About = lazy(() => import('./views/About'))

const pages = [
  ['journey', 'Journey', Route], ['computers', 'Computers', Cpu], ['computer', 'Inside the Computer', Box], ['orbits', 'Moon & Orbits', Orbit],
  ['toys', 'Toys', Gamepad2], ['code', 'Code Tour', CodeXml], ['about', 'About & Credits', Info],
] as const

declare global {
  interface Window {
    apollo?: { onNavigate: (callback: (page: string) => void) => () => void }
  }
}

class ViewBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }

  render() {
    if (!this.state.failed) return this.props.children
    return <section className="wrap page py-12" role="alert">
      <div className="eyebrow">Apollo 11 Explorer</div>
      <h1>This view couldn’t open</h1>
      <p className="copy mb-6">Reload to try again, or choose another section from the menu.</p>
      <button className="btn primary" onClick={() => location.reload()}>Reload</button>
    </section>
  }
}

function destination(id: string, { chapter }: ReturnType<typeof readRoute>) {
  if (id === 'journey') return `#/journey/${chapter}`
  return `#/${id}?chapter=${chapter}`
}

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
  return { section, word: params.get('word'), part: params.get('part'), view: params.get('view'), line: Number(params.get('line')), item: selected || item || '', craft, scenario, chapter: chapters[chapter - 1] ? chapter : 1 }
}

function App() {
  const [route, setRoute] = useState(readRoute)
  const [menu, setMenu] = useState(false)
  const [glossary, setGlossary] = useState(false)
  const { section, item, chapter } = route
  useEffect(() => {
    function navigate() {
      const next = readRoute()
      startTransition(() => setRoute(next))
      setMenu(false)
      setGlossary(false)
    }
    function escape(event: KeyboardEvent) { if (event.key === 'Escape') setMenu(false) }
    window.addEventListener('hashchange', navigate)
    window.addEventListener('keydown', escape)
    const unsubscribe = window.apollo?.onNavigate(page => {
      if (!pages.some(([id]) => id === page)) return
      document.querySelector<HTMLDialogElement>('dialog[open]')?.requestClose()
      const hash = destination(page, readRoute())
      if (location.hash === hash) navigate()
      else location.hash = hash
    })
    return () => {
      unsubscribe?.()
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('keydown', escape)
    }
  }, [])
  useLayoutEffect(() => {
    const label = pages.find(([id]) => id === section)?.[1]
    document.title = window.apollo ? `${label} · Apollo 11 Explorer`
      : section === 'journey' ? 'Apollo 11: Inside the Guidance Computers' : `${label} · Apollo 11`
    if (section === 'journey' && item) document.getElementById('chapters')?.scrollIntoView({ block: 'start' })
    else window.scrollTo(0, 0)
  }, [route])

  return <>
    <header className="masthead">
      <div className="wrap flex items-center justify-between gap-5">
        <a className="brand flex items-center gap-3" href="#/journey" onClick={() => { setMenu(false); window.scrollTo(0, 0) }}>
          <img src="./images/patch.webp" width="46" height="46" alt="" />
          <span>APOLLO <b>11</b></span>
        </a>
        <nav id="navigation" aria-label="Main" className={`main-nav ${menu ? 'open' : ''}`}>
          {pages.map(([id, label, Icon]) => <a key={id} href={destination(id, route)}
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
        <ViewBoundary key={section}>
          {section === 'journey' && <Journey number={chapter} />}
          {section === 'computers' && <Computers key={[item, route.craft, route.scenario, chapter].join('/')} {...route} />}
          {section === 'computer' && <Computer chapter={chapter} part={route.part} word={route.word} view={route.view} />}
          {section === 'orbits' && <Orbits key={item} item={item} chapter={chapter} />}
          {section === 'toys' && <Toys key={item} item={item} chapter={chapter} />}
          {section === 'code' && <CodeTour item={item} chapter={chapter} line={route.line} />}
          {section === 'about' && <About chapter={chapter} />}
        </ViewBoundary>
      </Suspense>
    </main>
    {glossary && <Glossary close={() => setGlossary(false)} />}
  </>
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
