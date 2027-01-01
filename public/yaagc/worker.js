// Block II DSKY interface for the bundled webAGC port of yaAGC.
// Channel numbers and lamp masks are octal. Relay numbers are decimal.
const codes = [21, 3, 25, 27, 15, 30, 28, 19, 29, 31]
const digit = value => '0123456789'[codes.indexOf(value & 31)] ?? ' '
const keyCodes = { V: 17, R: 18, K: 25, '+': 26, '-': 27, E: 28, C: 30, N: 31, 0: 16 }
const lamps = [
  ['VEL', 4], ['NO ATT', 8], ['ALT', 16], ['GIMBAL LOCK', 32], ['TRACKER', 128], ['PROG', 256],
]
const signals = [['TEMP', 8], ['KEY REL', 16], ['OPR ERR', 64], ['RESTART', 128], ['STBY', 256]]

export async function connect(wasm, rope) {
  if (rope.byteLength !== 73728) throw new Error('Invalid rope length')
  const memory = new WebAssembly.Memory({ initial: 5 })
  const badFd = () => 8
  const { instance } = await WebAssembly.instantiate(wasm, {
    env: { memory },
    wasi_snapshot_preview1: { fd_close: badFd, fd_fdstat_get: badFd, fd_seek: badFd, fd_write: badFd },
  })
  const core = instance.exports
  const address = core.malloc(rope.byteLength)
  new Uint8Array(memory.buffer).set(new Uint8Array(rope), address)
  core.set_fixed(address)
  core.free(address)
  return new Computer(core)
}

class Computer {
  constructor(core) {
    this.core = core
    this.reset()
  }

  reset() {
    this.relays = new Uint16Array(13)
    this.activity = this.flags = this.ticks = 0
    this.queue = []
    this.nextInput = 0
    this.core.cpu_reset()
    // Fast-forward a cold start. Acknowledge restart, select P00 and monitor
    // computer time. Only keyboard input goes in, no writes to erasable memory.
    this.advance(300)
    this.write(0o432, 0o20000) // set input mask for the active-low PRO switch
    for (const key of 'RV37E00EV16N36E') {
      this.key(key, true)
      this.advance(key === 'E' ? 100 : 20)
    }
    this.dirty = true
  }

  write(channel, value) {
    if (this.core.packet_write(channel, value) <= 0) throw new Error('Channel write failed')
  }

  key(key, down) {
    // Every 015 packet causes KEYRUPT, including zero. Only PRO has a
    // release packet. Its channel is shared with spacecraft switches.
    if (key === 'P') this.write(0o32, down ? 0 : 0o20000)
    else if (down) this.write(0o15, keyCodes[key] ?? Number(key))
  }

  sequence(keys) {
    for (const [index, key] of [...keys].entries()) {
      this.queue.push({ key, down: true, delay: 19, step: index })
      this.queue.push({ key, down: false, delay: key === 'E' ? 60 : 25, step: index })
    }
    this.queue.push({ done: true })
  }

  advance(count) {
    for (let i = 0; i < count; i++) {
      if (this.queue.length && this.ticks >= this.nextInput) {
        const event = this.queue.shift()
        const { key, down, delay } = event
        if (!event.done) {
          this.key(key, down)
          this.nextInput = this.ticks + (delay ?? (key === 'P' ? 17 : down ? 12 : 0))
        }
        if (event.step !== undefined || event.done) this.onStep?.(event)
      }
      // 256,000 memory cycles per 3 s. Drain even when catching up.
      this.core.cpu_step(++this.ticks % 3 ? 853 : 854)
      for (let p = this.core.packet_read(); p; p = this.core.packet_read()) {
        const channel = p >>> 16
        const value = p & 0x7fff
        if (channel === 0o10) {
          const index = value >> 11
          if (this.relays[index] === (value & 2047)) continue
          this.relays[index] = value & 2047
        } else if (channel === 0o11) this.activity = value
        else if (channel === 0o163) this.flags = value // hardware-modulated lamps / flash
        else continue
        this.dirty = true
      }
    }
  }

  frame() {
    this.dirty = false
    const relay = this.relays
    const pair = i => digit(relay[i] >> 5) + digit(relay[i])
    // Relay 8 starts at its low digit. Relay 3 straddles R2 and R3.
    const numbers = [8, 7, 6, 5, 4, 3, 2, 1].map(pair).join('').slice(1)
    const registers = [7, 5, 2].map((i, row) => {
      const sign = relay[i] & 1024 ? '+' : relay[i - 1] & 1024 ? '-' : ' '
      return sign + numbers.slice(row * 5, row * 5 + 5)
    })
    const lit = []
    for (const [name, mask] of lamps) if (relay[12] & mask) lit.push(name)
    for (const [name, mask] of signals) if (this.flags & mask) lit.push(name)
    if (this.activity & 2) lit.push('COMP ACTY')
    if (this.activity & 4) lit.push('UPLINK ACTY')
    return {
      mode: 'emulated', prog: pair(11), verb: pair(10), noun: pair(9), registers, lit,
      blank: !!(this.flags & 0o1000), flashOff: !!(this.flags & 0o40),
      keyRel: !!(this.activity & 0o20), error: !!(this.activity & 0o100), testing: !!(this.flags & 0o400 && relay[12] & 256),
    }
  }
}

async function load(path) {
  const response = await fetch(path)
  if (!response.ok) throw new Error('Missing AGC resource')
  return response.arrayBuffer()
}

if (typeof self !== 'undefined') {
  let computer, timer, last, paused = false
  function fail() {
    clearInterval(timer)
    self.postMessage({ failed: true })
  }
  function tick() {
    try {
      const now = performance.now()
      const elapsed = Math.floor((now - last) / 10)
      last += elapsed * 10
      computer.advance(Math.min(10, elapsed))
      if (computer.dirty) self.postMessage(computer.frame())
    } catch { fail() }
  }
  function schedule() {
    clearInterval(timer)
    last = performance.now()
    if (computer && !paused) timer = setInterval(tick, 16)
  }
  self.onmessage = async ({ data }) => {
    try {
      if (data.type === 'start') {
        if (!['Comanche055', 'Luminary099'].includes(data.program)) throw new Error('Unknown rope')
        computer = await connect(...await Promise.all([load('yaAGC.wasm'), load(data.program + '.bin')]))
        computer.onStep = event => self.postMessage({ sequence: event })
        self.postMessage(computer.frame())
        schedule()
      } else if (data.type === 'reset') {
        computer.reset()
        self.postMessage(computer.frame())
        schedule()
      } else if (data.type === 'key') computer.queue.push(data)
      else if (data.type === 'sequence') computer.sequence(data.keys)
      else if (data.type === 'pause' || data.type === 'resume') {
        paused = data.type === 'pause'
        schedule()
      }
    } catch { fail() }
  }
}
