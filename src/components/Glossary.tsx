import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Search, X } from 'lucide-react'
import { glossary, type TermId } from '../data/glossary'

export function Term({ id, children }: { id: TermId; children?: ReactNode }) {
  const [name, definition] = glossary[id]
  const tooltipId = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const [position, setPosition] = useState<{ left: number; top: number; above: boolean }>()

  function show() {
    const rect = trigger.current!.getBoundingClientRect()
    const above = rect.top > 225
    setPosition({
      left: Math.max(12, Math.min(rect.left + rect.width / 2 - 150, innerWidth - 312)),
      top: above ? rect.top - 10 : rect.bottom + 10,
      above,
    })
  }

  useEffect(() => {
    if (!position) return
    const hide = () => setPosition(undefined)
    const outside = (event: PointerEvent) => {
      if (!trigger.current?.contains(event.target as Node)) hide()
    }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') hide() }
    window.addEventListener('keydown', escape)
    window.addEventListener('pointerdown', outside)
    window.addEventListener('scroll', hide, true)
    window.addEventListener('resize', hide)
    return () => {
      window.removeEventListener('keydown', escape)
      window.removeEventListener('pointerdown', outside)
      window.removeEventListener('scroll', hide, true)
      window.removeEventListener('resize', hide)
    }
  }, [position])

  return <>
    <button className="term" ref={trigger} aria-describedby={position ? tooltipId : undefined}
      onFocus={event => { if (event.target.matches(':focus-visible')) show() }} onBlur={() => setPosition(undefined)}
      onPointerEnter={event => { if (event.pointerType === 'mouse') show() }}
      onPointerLeave={event => { if (event.pointerType === 'mouse') setPosition(undefined) }}
      onClick={event => { if (position && !event.currentTarget.matches(':hover')) setPosition(undefined); else show() }}>
      {children ?? id}
    </button>
    {position && createPortal(<span className="tooltip" id={tooltipId} role="tooltip"
      style={{ left: position.left, top: position.top, transform: position.above ? 'translateY(-100%)' : '' }}>
      <strong className="block mb-1 text-mint">{name}</strong>{definition}
    </span>, document.body)}
  </>
}

export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    // React's autoFocus runs while the native dialog is still closed.
    element.querySelector<HTMLInputElement>('input[type="search"]')?.focus()
    return () => element.close()
  }, [])
  return <dialog ref={dialog} onCancel={close} aria-label={title} onClick={event => {
    if (event.target === dialog.current) close()
  }}>
    <div className="p-5 sm:p-8">
      <div className="flex items-center justify-between gap-5 mb-5">
        <h2 className="text-2xl">{title}</h2>
        <button className="icon-button" onClick={close} aria-label="Close"><X size={20} /></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function Glossary({ close }: { close: () => void }) {
  const [query, setQuery] = useState('')
  const results = Object.entries(glossary).filter(([id, [name, text]]) =>
    `${id} ${name} ${text}`.toLowerCase().includes(query.trim().toLowerCase()),
  ).sort(([, [first]], [, [second]]) => first.localeCompare(second))
  return <Modal title="Mission glossary" close={close}>
    <label className="search"><Search size={19} /><input type="search" aria-label="Search glossary" value={query} placeholder="Search terms and definitions" onChange={event => setQuery(event.target.value)} /></label>
    <dl className="glossary-list mt-4 divide-y divide-edge">
      {results.map(([id, [name, text]]) => <div key={id} className="py-4">
        <dt className="font-semibold text-mint mb-1">{name}{/^[A-Z][A-Z0-9]+$/.test(id) && ` (${id})`}</dt>
        <dd className="copy text-[15px]">{text}</dd>
      </div>)}
      {!results.length && <div className="py-5">No matching terms. Try “orbit” or “memory”.</div>}
    </dl>
  </Modal>
}
