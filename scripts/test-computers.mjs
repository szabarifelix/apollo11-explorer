import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { connect } from '../public/yaagc/worker.js'
import { commands, sequence } from '../src/computers/panel.ts'
import { descent, display, events, startLesson } from '../src/computers/descent.ts'

const asset = name => readFileSync(new URL('../public/yaagc/' + name, import.meta.url))
const wasm = asset('yaAGC.wasm')
const empty = ['      ', '      ', '      ']
for (const program of ['Comanche055', 'Luminary099']) {
  const agc = await connect(wasm, asset(program + '.bin'))
  function check(verb, noun, registers) {
    const frame = agc.frame()
    assert.equal(frame.prog, '00')
    assert.equal(frame.error, false)
    assert.equal(frame.verb, verb)
    assert.equal(frame.noun, noun)
    if (registers) assert.deepEqual(frame.registers, registers)
    assert(!frame.lit.includes('PROG'))
  }
  function send(keys) {
    const presses = []
    let finished = false
    agc.onStep = event => {
      if (event.down) presses.push(event.key)
      if (event.done) finished = true
    }
    agc.sequence(keys)
    for (let i = 0; i < 2000 && !finished; i++) agc.advance(1)
    assert(finished)
    assert.equal(presses.join(''), keys)
  }
  // Check each from startup, then run them all on the same processor.
  for (const fresh of [true, false]) {
    for (const { code, keys } of commands) {
      if (fresh) agc.reset()
      send(sequence(keys, agc.frame()))
      const frame = agc.frame()
      assert.equal(frame.mode, 'emulated')
      if (code === 'V35') {
        assert(frame.testing)
        assert.deepEqual([frame.prog, frame.verb, frame.noun], ['88', '88', '88'])
        assert.deepEqual(frame.registers, Array(3).fill('+88888'))
        assert(frame.lit.includes('TEMP') && frame.lit.includes('PROG'))
        assert.equal(frame.lit.includes('VEL'), program === 'Luminary099')
        const phases = new Set()
        for (let i = 0; i < 150; i++) {
          agc.advance(1)
          phases.add(agc.frame().flashOff)
        }
        assert.equal(phases.size, 2)
        agc.advance(450)
        assert(!agc.frame().testing)
      } else if (code === 'V16 N36' || code === 'V06 N36') {
        check(keys.slice(1, 3), '36')
        assert.match(frame.registers[2], /^\+\d{5}$/)
        agc.advance(160)
        assert.equal(agc.frame().registers[2] !== frame.registers[2], code.startsWith('V16'))
      } else if (code === 'V05 N09') check('05', '09', Array(3).fill(' 00000'))
      else if (code === 'V37') check('  ', '  ', empty)
      else if (code === 'V25 N36') {
        check('23', '36', ['+00102', '+00033', '+00500'])
        send('V16N36E')
        check('16', '36')
        assert.deepEqual(agc.frame().registers.slice(0, 2), ['+00102', '+00033'])
        agc.reset()
      } else assert.fail('Add an assertion for ' + code)
    }
  }
  send('V06N36E')
  assert(agc.frame().keyRel)
  send('K')
  agc.advance(120)
  check('16', '36')
  send('V34EV25N36E-12345')
  assert.equal(agc.frame().registers[0], '-12345')
  send('C')
  assert.equal(agc.frame().registers[0], '      ')
  agc.reset()
  send('V37E')
  assert(agc.activity & 0o40)
  send('P')
  assert.equal(agc.activity & 0o40, 0)
  agc.reset()
  send('V00E')
  assert(agc.frame().error)
  send('R')
  assert(!agc.frame().error)
  agc.reset()
  check('16', '36')
  console.log(program, 'passed all sequences, error recovery and reset')
}

let lesson = startLesson('alarms')
assert.deepEqual(events.map((_, index) => {
  lesson = descent(lesson, { type: 'trigger', index })
  const frame = display(lesson)
  assert.equal(frame.mode, 'guided')
  assert.deepEqual([frame.verb, frame.noun], ['05', '09'])
  assert(frame.lit.includes('PROG'))
  lesson = descent(lesson, { type: 'recover' })
  assert(!display(lesson).lit.includes('PROG'))
  assert.equal(display(lesson).prog, frame.prog)
  return [frame.prog, frame.registers[0].trim()]
}), [['63', '01202'], ['63', '01202'], ['64', '01201'], ['64', '01202'], ['64', '01202']])
for (const [index, prog] of ['63', '64', '66'].entries()) {
  lesson = descent(lesson, { type: 'phase', index })
  assert.equal(display(lesson).prog, prog)
  assert.equal(display(lesson).noun, ['63', '64', '60'][index])
  assert.deepEqual(display(lesson).registers, [
    ['+55000', '+00000', '+50000'], ['+90 45', '-01200', '+07000'], ['+00500', '-00180', '+00550'],
  ][index])
  assert.deepEqual(lesson, startLesson('p' + prog))
}
console.log('Guided alarms and landing passed')
