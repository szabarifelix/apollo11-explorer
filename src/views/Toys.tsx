import { useState } from 'react'
import { Station, type Destination } from '../components/Station'

const challenges = [
  {
    id: 'alarms', chapter: 6, label: '1202 alarm',
    question: 'A 1202 alarm flashes. Steering resumes after the restart and Eagle is still on course. You’re in Houston. What do you recommend?',
    options: ['Continue and watch guidance', 'Abort immediately'], correct: 0,
    reason: '1202 meant the computer ran out of job slots. It resumed critical work, so controllers could recommend continuing while they watched for more trouble.',
  },
  {
    id: 'landing', chapter: 7, label: 'Landing mode',
    question: 'There are boulders ahead. You want to steer around them yourself while the computer controls the engine to maintain the descent rate you choose. Which program do you need?',
    options: ['P63 · Braking', 'P64 · Approach', 'P66 · Control descent rate'], correct: 2,
    reason: 'P63 slowed Eagle down. P64 brought the landing site into view. P66 let Armstrong steer while the computer adjusted engine power.',
  },
]

export default function Toys({ item, chapter }: Destination) {
  const [answer, setAnswer] = useState<number>()
  const task = challenges.find(entry => entry.id === item) ?? challenges[0]
  return <Station label="Toys / Decision preview" title={task.id === 'alarms' ? 'Make the restart decision' : 'Choose a landing mode'} chapter={chapter}>
    <nav className="choices" aria-label="Choose a challenge">
      {challenges.map(entry => <a className="btn" key={entry.id} href={`#/toys/${entry.id}?chapter=${entry.chapter}`} aria-current={task === entry ? 'page' : undefined}>{entry.label}</a>)}
    </nav>
    <div className="blueprint border border-edge py-10 sm:py-16 px-6">
      <div className="max-w-2xl">
        <p className="copy mb-6">{task.question}</p>
        <div className="flex flex-wrap gap-3">
          {task.options.map((choice, index) => <button key={choice} aria-pressed={answer === index} className="btn" onClick={() => setAnswer(index)}>{choice}</button>)}
        </div>
        <div role="status" className="copy">{answer !== undefined && <p className="mt-7"><strong>{answer === task.correct ? 'That’s the call Apollo 11 made.' : 'The crew took a different path.'}</strong> {task.reason}</p>}</div>
      </div>
    </div>
  </Station>
}
