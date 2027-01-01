import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { chapters, twoDigits } from '../data/chapters'

export type Destination = { item: string; chapter: number }

export function Station({ chapter, label, title, children }: {
  chapter: number; label: string; title: string; children: ReactNode
}) {
  return <section className="wrap page py-9 sm:py-14">
    <a className="back w-fit mb-10 hover:text-gold" href={`#/journey/${chapter}`}>
      <ArrowLeft size={17} /> Chapter {twoDigits(chapter)} · {chapters[chapter - 1].short}
    </a>
    <div className="eyebrow">{label}</div>
    <h1>{title}</h1>
    {children}
  </section>
}
