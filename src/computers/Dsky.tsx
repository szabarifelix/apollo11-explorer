import { useEffect, useRef, useState } from 'react'
import { labels, type Panel } from './panel'

const rows = [
  'UPLINK ACTY', 'TEMP', 'NO ATT', 'GIMBAL LOCK', 'STBY', 'PROG',
  'KEY REL', 'RESTART', 'OPR ERR', 'TRACKER', '', 'ALT', '', 'VEL',
]
const definitions: Record<string, string> = {
  'UPLINK ACTY': 'Receiving data from Earth', TEMP: 'Navigation unit temperature warning',
  'NO ATT': 'Orientation reference unavailable', 'GIMBAL LOCK': 'Navigation frames close to lining up',
  STBY: 'Computer on standby', PROG: 'Program alarm. Read the stored codes with V05 N09.',
  'KEY REL': 'A program wants the display back. Press KEY REL to return it.',
  RESTART: 'Computer restarted', 'OPR ERR': 'Entry error. Press RSET, then try again.',
  TRACKER: 'Tracking instrument warning', ALT: 'Landing radar altitude warning', VEL: 'Landing radar velocity warning',
}

// Seven individual phosphor segments, with slightly tapered ends.
const masks = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f]
const segments = [
  'M2 1L4 0H16L18 1L15 4H5Z', 'M19 2L20 4V15L18 17L16 15V5Z',
  'M18 19L20 21V32L19 34L16 31V21Z', 'M2 35L5 32H15L18 35L16 36H4Z',
  'M2 19L4 21V31L1 34L0 32V21Z', 'M1 2L4 5V15L2 17L0 15V4Z', 'M2.5 18L5 16H15L17.5 18L15 20H5Z',
]

function Digits({ name, value, off }: { name: string; value: string; off?: boolean }) {
  return <span className="digits" role="img" aria-label={name + ' ' + (off ? 'blank' : value.trim() || 'blank')} data-value={value}>
    {[...value].map((c, i) => <svg key={i} viewBox="0 0 20 36" aria-hidden="true">
      {value.length === 6 && i === 0 ? <>
        <path className={!off && c !== ' ' ? 'lit' : ''} d="M1 16H19V20H1Z" />
        <path className={!off && c === '+' ? 'lit' : ''} d="M8 9H12V27H8Z" />
      </> : segments.map((path, bit) => <path key={bit} d={path} className={!off && c !== ' ' && (masks[Number(c)] & (1 << bit)) ? 'lit' : ''} />)}
    </svg>)}
  </span>
}

const columns = ['VN', '+-0', '741', '852', '963', 'CPK', 'ER']
const shortcuts: Record<string, string> = { ENTER: 'E', BACKSPACE: 'C', '=': '+' }

type KeypadProps = {
  disabled: boolean
  pressed?: string
  input: (key: string, down: boolean) => void
}

function Keypad({ disabled, pressed, input }: KeypadProps) {
  const held = useRef(new Set<string>())
  const [active, setActive] = useState('')
  const entry = useRef(false)

  function press(key: string) {
    if (held.current.has(key)) return
    held.current.add(key)
    setActive(key)
    input(key, true)
  }
  function release(key: string) {
    if (!held.current.delete(key)) return
    setActive(previous => previous === key ? '' : previous)
    input(key, false)
  }

  useEffect(() => {
    if (disabled) return
    const handle = (event: KeyboardEvent) => {
      const code = event.key.toUpperCase()
      const key = shortcuts[code] ?? code
      if (key.length !== 1 || !columns.some(column => column.includes(key))) return
      if (event.type === 'keyup') return release(key)
      if (event.metaKey || event.ctrlKey || event.altKey || document.querySelector('dialog[open]')) return
      if (code === 'ENTER' && !entry.current && event.target instanceof Element && event.target.closest('button,a,summary')) return
      event.preventDefault()
      if (event.repeat) return
      entry.current = key !== 'E'
      press(key)
    }
    const clear = () => {
      held.current.forEach(release)
      entry.current = false
    }
    const resetEntry = () => { entry.current = false }
    window.addEventListener('keydown', handle)
    window.addEventListener('keyup', handle)
    window.addEventListener('blur', clear)
    window.addEventListener('focusin', resetEntry)
    return () => {
      clear()
      window.removeEventListener('keydown', handle)
      window.removeEventListener('keyup', handle)
      window.removeEventListener('blur', clear)
      window.removeEventListener('focusin', resetEntry)
    }
  }, [disabled, input])

  return <div className="keypad">
    {columns.map(column => <div key={column}>{[...column].map(key =>
      <button key={key} type="button" disabled={disabled} data-key={key} data-pressed={pressed === key || active === key}
        title={labels[key] ? labels[key] + ' (' + key + ')' : key}
        onPointerDown={event => {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          press(key)
        }}
        onPointerUp={() => release(key)}
        onPointerCancel={() => release(key)}
        onLostPointerCapture={() => release(key)}
        onClick={event => {
          if (event.detail === 0) { press(key); release(key) }
          // After a pointer click Enter should submit the DSKY entry, not
          // click the focused digit again. Tab focus still activates buttons.
          else entry.current = key !== 'E'
        }}>
        <span>{labels[key] ?? key}</span>
      </button>
    )}</div>)}
  </div>
}

export function Dsky({ panel, inspect, ...keys }: KeypadProps & { panel?: Panel; inspect?: (lamp: string) => void }) {
  const Activity = inspect ? 'button' : 'span'
  const off = !panel || panel.blank
  return <div className="dsky-container">
    <div className="dsky" role="group" aria-label="DSKY display and keyboard">
      {[0, 1, 2, 3].map(n => <i className="screw" key={n} />)}
      <div className="instruments">
        <div className="lamps">
          {rows.map((name, i) => inspect && name ?
            <button key={i} className={panel?.lit.includes(name) ? 'on' : ''} aria-label={name+' lamp'}
              aria-pressed={panel?.lit.includes(name)} onClick={() => inspect(name)}>{name}</button> :
            <span key={i} className={panel?.lit.includes(name) ? 'on' : ''}
            aria-label={name ? name + (panel?.lit.includes(name) ? ' on' : ' off') : undefined}
            title={definitions[name]}>{name}</span>)}
        </div>
        <div className={off ? 'glass off' : 'glass'}>
          <div className="windows">
            <Activity aria-label={inspect ? 'COMP ACTY lamp' : 'COMP ACTY ' + (panel?.lit.includes('COMP ACTY') ? 'on' : 'off')}
              aria-pressed={inspect && panel?.lit.includes('COMP ACTY')} onClick={inspect && (()=>inspect('COMP ACTY'))}
              className={panel?.lit.includes('COMP ACTY') ? 'activity on' : 'activity'} title="Computer activity">COMP<br />ACTY</Activity>
            {(['prog', 'verb', 'noun'] as const).map(field => <div key={field}>
              <b>{field.toUpperCase()}</b>
              <Digits name={field.toUpperCase()} value={panel?.[field] ?? '  '} off={off || (field !== 'prog' && panel?.flashOff)} />
            </div>)}
          </div>
          {[0, 1, 2].map(n => <div className="register" key={n}>
            <Digits name={'R' + (n + 1)} value={panel?.registers[n] ?? '      '} off={off} />
          </div>)}
        </div>
      </div>
      <Keypad {...keys} />
    </div>
  </div>
}
