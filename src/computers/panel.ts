export type Panel = {
  mode: 'emulated' | 'guided'
  prog: string
  verb: string
  noun: string
  registers: string[]
  lit: string[]
  flashOff?: boolean
  blank?: boolean
  keyRel?: boolean
  error?: boolean
  testing?: boolean
}

export const labels: Record<string, string> = {
  V: 'VERB', N: 'NOUN', R: 'RSET', K: 'KEY REL', E: 'ENTR', C: 'CLR', P: 'PRO', '-': '−',
}

export const commands = [
  {
    code: 'V35', title: 'Lamp test', keys: 'V35E',
    hint: 'Check the lights and every digit. Look for rows of 8s and flashing lamps for about five seconds. Some 8s stay until the next command.',
  },
  {
    code: 'V16 N36', title: 'Watch the clock', keys: 'V16N36E',
    hint: 'Follow computer time as it ticks. Read the rows as hours, minutes, then seconds with two decimal places. +01234 means 12.34 seconds.',
  },
  {
    code: 'V06 N36', title: 'Freeze a time reading', keys: 'V06N36E',
    hint: 'Take a snapshot of the same clock. The numbers hold still while the computer keeps counting. Run it twice to see the difference.',
  },
  {
    code: 'V05 N09', title: 'Read alarm codes', keys: 'V05N09E',
    hint: 'Check the three alarm registers, where the computer saves fault codes in base eight. All zeros mean the log is clear. Try the alarm lesson to see an overload.',
  },
  {
    code: 'V37', title: 'Select program 00', keys: 'V37E00E',
    hint: 'Ask to change programs. When VERB and NOUN flash, enter 00 for idle. Watch PROG return to 00 and the other windows go dark.',
  },
  {
    code: 'V25 N36', title: 'Set the clock to descent', keys: 'V25N36E+00102E+00033E+00500E',
    hint: 'Set this computer’s clock to 102 hours, 33 minutes, 5 seconds after launch, when Eagle began braking. Watch the prompts change from 21 to 22 to 23 as each row loads. Then try “Watch the clock.”',
  },
]

export function sequence(keys: string, panel?: Panel) {
  // A single display request does not dismiss an existing monitor.
  const stop = (keys.startsWith('V0') || keys.startsWith('V25')) && (panel?.verb === '16' || panel?.keyRel)
  return (panel?.error && !panel.testing ? 'R' : '') + (stop ? 'V34E' : '') + keys
}
