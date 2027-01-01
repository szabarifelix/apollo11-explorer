import { useCallback, useEffect, useRef, useState } from 'react'
import type { Panel } from './panel'

export function useComputer(program: string | null, click: () => void) {
  const worker = useRef<Worker | null>(null)
  const [attempt, retry] = useState(0)
  const [failed, setFailed] = useState(false)
  const [panel, setPanel] = useState<Panel>()
  const [run, setRun] = useState<{ keys: string; step: number; pressed?: string }>()
  const [paused, setPaused] = useState(false)
  const pause = useRef(false)
  const sound = useRef(click)
  useEffect(() => { sound.current = click }, [click])

  useEffect(() => {
    if (!program) return
    let session: Worker
    let timeout: number
    function fail() {
      if (worker.current !== session) return
      window.clearTimeout(timeout)
      session.terminate()
      worker.current = null
      setFailed(true)
      setPanel(undefined)
      setRun(undefined)
    }
    function visibility() {
      session.postMessage({ type: document.hidden || pause.current ? 'pause' : 'resume' })
    }
    try {
      session = new Worker('./yaagc/worker.js', { type: 'module' })
      worker.current = session
      session.onmessage = ({ data }) => {
        if (worker.current !== session) return
        window.clearTimeout(timeout)
        if (data.failed) return fail()
        if (data.sequence) {
          const { key, down, step, done } = data.sequence
          if (down) sound.current()
          setRun(current => !current || done ? undefined : { keys: current.keys, step, pressed: down ? key : undefined })
        } else setPanel(data)
      }
      session.onerror = fail
      timeout = window.setTimeout(fail, 15000)
      session.postMessage({ type: 'start', program })
      visibility()
      document.addEventListener('visibilitychange', visibility)
    } catch { setFailed(true) }
    return () => {
      worker.current = null
      session?.terminate()
      window.clearTimeout(timeout)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [program, attempt])

  function togglePause(value: boolean) {
    pause.current = value
    setPaused(value)
    worker.current?.postMessage({ type: value || document.hidden ? 'pause' : 'resume' })
  }

  function reset() {
    setPanel(undefined)
    setRun(undefined)
    togglePause(false)
    if (failed) {
      setFailed(false)
      retry(n => n + 1)
    } else worker.current?.postMessage({ type: 'reset' })
  }

  const input = useCallback((key: string, down: boolean) => {
    if (down) sound.current()
    worker.current?.postMessage({ type: 'key', key, down })
  }, [])

  function send(keys: string) {
    setRun({ keys, step: -1 })
    worker.current?.postMessage({ type: 'sequence', keys })
  }

  return { panel, failed, input, reset, paused, togglePause, run, send }
}

// Web Audio is optional. Initialize only in a user gesture and close on exit.
export function useSound() {
  const context = useRef<AudioContext | null>(null)
  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem('dsky-muted') === 'true' } catch { return false }
  })
  useEffect(() => () => {
    context.current?.close().catch(() => {})
    context.current = null
  }, [])

  function play(kind: 'alarm' | 'click' | 'enable') {
    if (muted || document.hidden) return
    try {
      const audio = context.current ??= new AudioContext()
      if (audio.state === 'suspended') void audio.resume().catch(() => {})
      if (kind === 'enable') return
      const now = audio.currentTime
      const alarm = kind === 'alarm'
      const gain = audio.createGain()
      gain.connect(audio.destination)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(alarm ? 0.06 : 0.19, now + 0.002)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (alarm ? 0.48 : 0.065))
      const tone = audio.createOscillator()
      tone.type = alarm ? 'sine' : 'triangle'
      tone.frequency.setValueAtTime(alarm ? 750 : 540, now)
      if (!alarm) {
        tone.frequency.exponentialRampToValueAtTime(90, now + 0.027)
        const noise = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.009), audio.sampleRate)
        const samples = noise.getChannelData(0)
        for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() - 0.5) * (1 - i / samples.length)
        const snap = audio.createBufferSource()
        snap.buffer = noise
        snap.connect(gain)
        snap.start()
      }
      tone.connect(gain)
      tone.start()
      tone.stop(now + 0.5)
    } catch { /* Audio may be disabled by the host. */ }
  }

  function toggle() {
    setMuted(!muted)
    try { localStorage.setItem('dsky-muted', String(!muted)) } catch { /* Private session */ }
  }
  return { muted, toggle, play }
}
