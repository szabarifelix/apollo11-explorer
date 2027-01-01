export const computers = {
  columbia: { ship: 'Columbia', module: 'Command module', program: 'Comanche055' },
  eagle: { ship: 'Eagle', module: 'Lunar module', program: 'Luminary099' },
} as const

export const emulationInfo = {
  mode: 'Real AGC emulation',
  engine: 'yaAGC · WebAssembly',
  summary: 'The live display and keyboard run on yaAGC, a WebAssembly emulator of the Apollo Guidance Computer. Columbia runs Comanche055 and Eagle runs Luminary099.',
  limits: 'The binaries are reconstructions assembled from the 1969 listings. Live sessions start with automatic keystrokes to select program 00 and show the clock. Switches use default settings with no connected sensors, radar or spacecraft. The guided alarm and landing displays use simulated workloads and flight readings at historical times. Journey illustrations, orbit events and Toys are separate from the emulator.',
  port: 'https://github.com/michaelfranzl/webAGC/tree/0575ea7a1231e3948bae7d2c22a6ac146da0c38d',
  source: 'https://github.com/michaelfranzl/virtualagc/tree/ddc65e7bed41f1301921b934fcbaaee93db99dda',
  ropes: 'https://github.com/virtualagc/virtualagc/tree/92a74ef1c88aede2e4ba0a86c6585c9ea911226d',
}
