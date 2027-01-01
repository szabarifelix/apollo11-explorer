import { ExternalLink } from 'lucide-react'
import { Station, type Destination } from '../components/Station'
import { Term } from '../components/Glossary'
import { chapters } from '../data/chapters'
import { computers } from '../data/emulationInfo'
import archive from '../data/agc/excerpts.json'

function CodeLine({ source }: { source: string }) {
  const comment = source.indexOf('#')
  if (comment === -1) return source
  return <>{source.slice(0, comment)}<span className="text-mint">{source.slice(comment)}</span></>
}

export default function CodeTour({ item, chapter }: Destination) {
  const id = Object.hasOwn(archive.files, item) ? item as keyof typeof archive.files : chapters[chapter - 1].code
  const routine = archive.files[id]
  const listing = `${archive.repo}/blob/${archive.commit}/${routine.program}/${routine.file}`
  return <Station label={`Code Tour / ${routine.program}`} chapter={chapter} title={routine.title}>
    <select aria-label="Choose a routine" className="btn max-w-full mb-6" value={id}
      onChange={event => { location.hash = `/code/${event.target.value}?chapter=${chapter}` }}>
      {Object.values(computers).map(({ ship, program }) => <optgroup key={ship} label={`${ship} · ${program}`}>
        {Object.entries(archive.files).filter(([, entry]) => entry.program === program).map(([key, entry]) => <option key={key} value={key}>{entry.title}</option>)}
      </optgroup>)}
    </select>
    <p className="copy max-w-3xl mb-5">{routine.note}</p>
    <p className="text-muted text-sm mb-7">Original <Term id="assembly">assembly language</Term> excerpts. <span className="text-mint">Green comments</span> are notes from the listing. Start at the <span className="text-gold">gold line</span>.</p>
    <div key={id} className="space-y-6">
      {routine.sections.map(({ first, focus, lines }) => {
        const last = first + lines.length - 1
        return <section key={first} className="overflow-hidden border border-edge rounded-xl">
          <a className="flex flex-wrap gap-2 justify-between bg-deck py-4 px-5 font-mono text-sm hover:text-gold" href={`${listing}#L${first}-L${last}`} target="_blank" rel="noreferrer">
            <span className="break-all">{routine.file}</span><span className="flex items-center gap-2 text-gold">Lines {first}–{last} <ExternalLink size={14} /></span>
          </a>
          <pre tabIndex={0} aria-label={`Source lines ${first} to ${last}`} className="overflow-auto py-3 bg-[#060a0e] text-sm leading-6">
            <code className="block w-max min-w-full">{lines.map((source, offset) => <span className={`block pr-5 ${first + offset === focus ? 'bg-gold/12 text-gold' : ''}`} key={offset}>
              <span className="inline-block w-16 pr-5 text-right text-muted select-none" aria-hidden>{first + offset}</span><CodeLine source={source} />
            </span>)}</code>
          </pre>
        </section>
      })}
    </div>
  </Station>
}
