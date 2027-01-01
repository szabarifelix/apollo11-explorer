import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Box, ChevronLeft, ChevronRight, CodeXml, Maximize2, Play, RotateCcw } from 'lucide-react'
import { Modal } from '../components/Glossary'
import { chapters, twoDigits, type Chapter } from '../data/chapters'

function Hero() {
  return <section className="hero">
    <div className="panorama" aria-hidden="true">
      <div className="annotation"><span />LM-5 <b>/</b> EAGLE</div>
    </div>
    <div className="wrap relative">
      <div className="eyebrow flex items-center gap-3"><span className="stripes" /> Guided Journey</div>
      <h1>Inside the Guidance<br />Computers</h1>
      <p>Explore the computers, code, and people that guided Apollo 11 to the Moon and back.</p>
    </div>
  </section>
}

function ChapterNav({ number }: { number: number }) {
  const track = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const list = track.current!
    const active = list.children[number - 1] as HTMLElement
    const center = () => {
      list.scrollLeft = active.offsetLeft - (list.clientWidth - active.offsetWidth) / 2
    }
    center()
    const observer = new ResizeObserver(center)
    observer.observe(list)
    observer.observe(active)
    return () => observer.disconnect()
  }, [number])
  return <nav id="chapters" aria-label="Journey chapters">
    <div className="wrap flex items-center">
      <button className="step-arrow" aria-label="Previous chapter" disabled={number === 1} onClick={() => { location.hash = `/journey/${number - 1}` }}><ChevronLeft /></button>
      <ol ref={track}>
        {chapters.map(({ short, icon: Icon }, index) => <li key={short} className={index + 1 < number ? 'past' : ''}>
          <a href={`#/journey/${index + 1}`} aria-current={number === index + 1 ? 'step' : undefined}>
            <span className="node"><Icon size={22} strokeWidth={1.7} /></span>
            <span>{short}</span>
          </a>
        </li>)}
      </ol>
      <button className="step-arrow" aria-label="Next chapter" disabled={number === chapters.length} onClick={() => { location.hash = `/journey/${number + 1}` }}><ChevronRight /></button>
    </div>
  </nav>
}

function Visual({ image, caption }: Chapter) {
  if (image === 'clock' || image === 'alarm') return <div className="readout">
    {image === 'clock' ? <div className="flex gap-10"><span>VERB<b>06</b></span><span>NOUN<b>36</b></span></div>
      : <><span className="text-gold">PROG lamp</span><b>01202</b><span>R1 · Alarm code</span></>}
  </div>
  return <img src={`./images/${image}.webp`} className={image === 'agc' ? 'drawing' : 'photo'} alt={caption} />
}

function Figure({ chapter, number }: { chapter: Chapter; number: number }) {
  const [expanded, setExpanded] = useState(false)
  return <>
    <button className="figure blueprint" onClick={() => setExpanded(true)} aria-label={`Enlarge figure: ${chapter.caption}`}>
      <div className="figure-top"><span>FIG. {twoDigits(number)}</span><Maximize2 size={17} /></div>
      <Visual {...chapter} />
      <span className="figure-label">{chapter.caption}</span>
    </button>
    {expanded && <Modal title={chapter.caption} close={() => setExpanded(false)}>
      <div className="full-image blueprint"><Visual {...chapter} /></div>
      <p className="copy mt-5">{chapter.detail}</p>
      <div className="eyebrow mt-4">{chapter.image.includes('-') ? `NASA / ${chapter.image}` : 'Educational illustration'}</div>
    </Modal>}
  </>
}

export default function Journey({ number }: { number: number }) {
  const chapter = chapters[number - 1]
  return <>
    <Hero />
    <ChapterNav number={number} />
    <article key={number} className="wrap story" aria-live="polite">
      <div className="story-text">
        <div className="eyebrow flex items-center gap-3">Chapter {twoDigits(number)} <span className="chapter-rule" /> <span className="text-muted">{twoDigits(chapters.length)}</span></div>
        <h2>{chapter.title}</h2>
        <div className="copy space-y-4">{chapter.story}</div>
      </div>
      <aside>
        <Figure chapter={chapter} number={number} />
        <dl className="stats">
          {chapter.stats.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
        </dl>
      </aside>
      <div className="actions flex flex-wrap items-center gap-3">
        {number === 1 && <a className="btn primary" href="#/computer?chapter=1"><Box size={18}/> Explore the computer in 3D</a>}
        <a className={number === 1 ? 'btn' : 'btn primary'} aria-label={`Try it: ${chapter.action}`} title={chapter.action} href={`#/${chapter.tryLink}${chapter.tryLink.includes('?') ? '&' : '?'}chapter=${number}`}><Play size={16} fill="currentColor" /> Try it</a>
        <a className="btn" href={`#/code/${chapter.code}?chapter=${number}`}><CodeXml size={19} /> See the real code</a>
        <p className="basis-full text-sm text-muted">{chapter.action}.</p>
      </div>
    </article>
    <nav className="wrap pager" aria-label="Continue the journey">
      {number > 1 && <a href={`#/journey/${number - 1}`}><ArrowLeft size={18} />{chapters[number - 2].short}</a>}
      {number < chapters.length ? <a href={`#/journey/${number + 1}`}>Next: {chapters[number].short}<ArrowRight size={18} /></a>
        : <a href="#/journey"><RotateCcw size={17} />Restart journey</a>}
    </nav>
  </>
}
