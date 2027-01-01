# Apollo 11: Inside the Guidance Computers

## Run and publish

Use Node 22.12+ (tested with 24) and npm. `npm ci` installs the locked dependencies. Run `npm run dev` for local work, or `npm run build` followed by `npm run preview` to check the static output. The build runs strict TypeScript checking before Vite. Upload **all** of `dist/` to a static HTTP(S) host, including `yaagc/` and `notices/`. No server-side routes, account, API key, runtime CDN or database are needed. Opening `index.html` directly via `file:` is not supported: browsers restrict modules, workers and local fetches.

`src/main.tsx` keeps the navigation, glossary and Journey in the entry bundle. Each other view has its own React lazy import. Vite’s relative base and hash routes work under a subdirectory without rewrites. A link such as `#/code/executive?chapter=6&line=147` selects the 1201 excerpt, reveals its focus line and retains its return chapter; `#/journey/6` opens that chapter directly. `src/data/chapters.tsx` owns the story, facts, visual, action and source ID. Its type-only archive import checks links without shipping listing text on initial load. Only the current chapter image is mounted. Fonts and imagery are local.

## Two distinct kinds of source

**For reading:** `src/data/agc/excerpts.json` contains 620 lines across 28 guided entries from [chrislgarry/Apollo-11](https://github.com/chrislgarry/Apollo-11/tree/d2474c779319edc653d745d397222b99431ca57f), identified there as public domain. These are digital transcriptions of printed listings, including editorial material, not scans. Code Tour preserves the filenames, spelling, tabs, comments and one-based line numbers. Each excerpt links to its exact range at the pinned revision. Titles and notes are teaching material, not historical quotations.

To reproduce the checked-in JSON, run from the project root:

```sh
git clone https://github.com/chrislgarry/Apollo-11.git ../apollo-listings
npm run ingest -- ../apollo-listings
git diff -- src/data/agc/ public/notices/apollo-11.txt
```

`scripts/ingest.mjs` reads the pinned Git objects, not a mutable working tree. Each window specifies first line, last line, focus line and an expected fragment. Missing files, invalid ranges or unexpected focus text stop ingestion. To change revisions, review the windows and notes against the new listings, update the About permalink, regenerate, and compare the diff. This is not a build step.

**For execution:** the binary ropes are assembled Virtual AGC reconstructions of the two Apollo 11 program revisions, not dumps from flown hardware or outputs assembled from our excerpts. Do not equate Git line numbers with AGC memory addresses. The executable assets are copied unmodified from [webAGC, revision 0575ea7](https://github.com/michaelfranzl/webAGC/tree/0575ea7a1231e3948bae7d2c22a6ac146da0c38d). Its [demo manifest](https://github.com/michaelfranzl/webAGC/blob/0575ea7a1231e3948bae7d2c22a6ac146da0c38d/demo/README.md) points to [Virtual AGC revision 92a74ef](https://github.com/virtualagc/virtualagc/tree/92a74ef1c88aede2e4ba0a86c6585c9ea911226d) for both builds.

| Upstream path | Bytes | SHA-256 |
| --- | ---: | --- |
| `src/yaAGC.wasm` | 132617 | `a595f3ad3cc6833638b49879e2d41149a7327b1a10577828f50466d6c7747f14` |
| `demo/agc/Comanche055.bin` | 73728 | `2ba31de9291cd10fb351a64d261bae8514a1cb75b4651bfa6a135dfa821a2d79` |
| `demo/agc/Luminary099.bin` | 73728 | `1f5326e038de5b741b2f27b01ec949dbd688cf1906994e997402587c8628f40e` |

The engine is Ronald Burkey and contributors’ yaAGC, ported by Michael Karl Franzl (GPL-2.0-or-later). Its exported `version()` returned `2020-12-24 ddc65e7be`. The port identifies the [corresponding C source](https://github.com/michaelfranzl/virtualagc/tree/ddc65e7bed41f1301921b934fcbaaee93db99dda). `public/yaagc/source.tar.gz` includes that revision’s `yaAGC/`, root makefiles and license files; `COPYING` and the unminified DSKY worker are served alongside it. About & Credits links to these files. To inspect the build, extract the archive and see `yaAGC/Makefile`, target `yaAGC.wasm` with `WASI=yes`, the WASI SDK, `wasm-opt` and `wasm-strip`. The app uses the published binary, not a new local compiler build. Keep these downloads together when redistributing or updating the engine.

## Pass 2 computer sessions

The live Computers view starts a dedicated ES module worker at `public/yaagc/worker.js`. It loads only the selected rope and WASM (about 202 KiB combined), supplies five initial memory pages, and returns WASI `BADF` for unused file descriptors. It copies the rope through `set_fixed`, calls `cpu_reset`, then fast-forwards through a cold start and keyboard commands `RSET V37E 00E V16N36E`. This puts the computer in idle program 00 and shows its ticking clock. The initial seconds on screen include this setup time. No erasable memory is patched.

The worker advances 256,000 cycles per three simulated seconds in 10 ms batches paced against `performance.now()`. It caps catch-up at 100 ms and drains output after each batch. The [Virtual AGC I/O protocol](https://www.ibiblio.org/apollo/developer.html) defines the display relays and lamp bits. Channel 010 contains digits, signs and lamp relay 12. Channel 011 supplies activity and logical flags. Channel 0163 supplies yaAGC’s modulated lamps, blanking and VERB/NOUN flash. The faceplate has 14 lamp windows with two unused positions. The LM rope also drives ALT and VEL during lamp test.

The input queue orders press and release events in computer time. Regular keys generate one interrupt on channel 015 on depression. Writing zero on release would generate a second interrupt. PRO uses both edges of active-low bit 14 on channel 032 with a mask to preserve other switches. Cheat-sheet commands use the same path. A preceding V34 ENTR stops a monitor before a one-time display or clock load. The worker reports each step for key animation and optional Web Audio. RSET clears warnings. Restart cold-boots the selected computer. Pausing or hiding the tab freezes both the computer and its input queue.

`src/computers/useComputer.ts` owns the worker lifetime. A change of craft, lesson or route terminates the worker and discards its output. Failure shows a retry. The two display modes share the renderer in `Dsky.tsx`. Live mode uses flight software output with default switch inputs, no connected radar, sensors or vehicle physics. Guided mode runs no emulator. The lesson reducer in `descent.ts` uses [NASA event times](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm) and illustrative readings, including example job and math workspace occupancy. The alarm lesson models an injected backlog and restart. It does not generate radar interrupts. Landing display scales come from Luminary099’s ASSEMBLY_AND_OPERATION_INFORMATION and PINBALL_NOUN_TABLES listings.

Use `#/computers?craft=cm` or `#/computers?craft=lm`. The old `/columbia` and `/eagle` hash paths still work. Scenarios `alarms`, `1202`, `1201`, `landing`, `p63`, `p64` and `p66` select Eagle’s lessons. Add `&chapter=6` to preserve the Journey return link. The mission replay and Toys remain independent. Keep source search data inside Code Tour.

## Pass 3 orbital replay

The Moon & Orbits menu opens paused at powered descent. Use `#/orbits?phase=launch` to start at zero or add `&chapter=5` to set the Journey return link. The milestone IDs are `launch`, `parking`, `tli`, `coast`, `loi`, `undocking`, `pdi`, `touchdown`, `ascent`, `rendezvous`, `docking`, `tei`, `entry` and `splashdown`. Every intermediate phase in `src/orbits/mission.ts` also has a route, including `p64` and `p66`. Previous links such as `#/orbits/descent?chapter=5` still work. Milestone jumps pause playback and restore automatic framing. Dragging, zooming or choosing a camera overrides automatic framing until reset or another jump.

The replay uses ground elapsed time (GET) in seconds from launch. Each pair of adjacent milestones gets equal space on the slider. Playback advances in elapsed seconds times the selected speed. With the slider focused, arrow keys move one second and Shift plus an arrow moves one minute. Event times follow [NASA SP-4029](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm) rounded to whole seconds. The ten-minute preview of lunar orbit targeting is illustrative. Program labels represent tasks during each phase. For example, the [Apollo 11 flight plan](https://www.nasa.gov/wp-content/uploads/2025/11/a11fltpln-final-reformat.pdf) specifies P47 for monitoring the Saturn stage at translunar injection. This replay never drives yaAGC.

`flight.ts` computes approximate heights and speeds in km and km/s. It uses circular and elliptical orbit estimates, a precomputed speed profile along the Earth–Moon corridor scaled to the two coast durations, and timed curves for powered flight and docking. Transfer distances are measured from the indicated body's surface. The reference switches near the Moon. The visual paths in `scene.ts` use a fixed Earth and Moon, curved transfer arcs, enlarged orbit heights and spacecraft, and an expanded approach to the landing site. The visual scale, illumination and camera angles are chosen for readability. The lunar prime meridian faces Earth. The marker uses the [mission summary](https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11a_Summary.htm) location of about 0.67° N, 23.47° E.

The lazy Orbits and Inside the Computer views share the Three.js core and renderer chunks and OrbitControls. Only Orbits loads the local planet maps. Run `node scripts/orbit-maps.mjs` to reproduce both checked-in PNGs with Node alone. The lunar texture packs slope components in red and green and reflectance in blue. The Earth map combines hand-drawn continent outlines with procedural clouds, ice and terrain. Rendering is demand-driven while paused. The scene owns its canvas, resize observer, controls and GPU resources. WebGL 2 failure leaves the timeline and telemetry usable.

Run `npm run test:orbits` for timeline inversion, state ranges, descent, ascent and docking checks. In Chrome, verify a fresh Journey load has no Three.js or map requests. Test the Journey links, all presets, drag and pinch or scroll, playback through splashdown, mobile milestone scrolling, leaving the view and a disabled WebGL context.

## Pass 4 toys and listing browser

The Toys shell loads only the selected activity. Use `#/toys?toy=lander`, `orbit`, `dsky-explorer` or `overload` and append `&chapter=7` to preserve a return chapter. The old landing and alarms paths also work. Changing activities unmounts the previous animation, listeners and timers.

* Land the Eagle renders a cached, procedural lunar landscape and a moving vehicle on Canvas. The model uses metres, seconds, 1.62 m/s² gravity, constant mass, a maximum acceleration of 3.6 m/s² and substeps of at most 1/120 s. Arrow keys and the slider adjust thrust or the P66 target rate. Left and right change pitch. Losing focus pauses the flight. Fuel, boundaries, scoring and touchdown tolerances are game parameters.
* Fire the Engine uses planar lunar gravity in km and seconds. Each impulse changes radial and tangential velocity at the chosen point. The eccentricity vector and angular momentum determine the new path. Coast solves Kepler’s equation with bounded bisection. The plot follows the current distance on very wide orbits. A surface intersection or escape ends the experiment until undo or reset. Escape only establishes an unbound lunar trajectory. The model has no Earth gravity. The Moon disc is another output of `scripts/orbit-maps.mjs`.
* The DSKY explorer adds optional lamp buttons to the shared panel. It previews local entry and Verb 35 without starting a worker. Open the live keyboard for flight software behavior.
* The overload lab shares the guided lesson’s capacities and alarm rules. Math requests check the five VAC areas before the eight core sets. For the allocation see Luminary099 ERASABLE_ASSIGNMENTS lines 374–383. The SLEW experiment represents time lost to counter updates as a growing backlog. Its job mix and timing are illustrative. See [Don Eyles on the radar interface](https://www.klabs.org/history/apollo_11_alarms/eyles_2004/eyles_2004.htm) and [NASA’s annotated transcript at 102:35:38](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html).

The ingestion script also exports all 175 .agc files (130,186 lines) from both pinned directories into `src/data/agc/listings.json` and copies their public domain notice. Code Tour requests that asset locally on mount. The guided excerpts render independently while the full text loads. Search collapses whitespace and ignores case. Full files are paged in 40-line windows with pinned upstream links. Next and previous match move between matching lines across all filtered files. `src/code/guide.ts` holds one explanation per focus line. `Listing.tsx` distinguishes original comments from instructions and highlights literal search hits without changing the source text.

Run `npm run test:toys` for both landing modes, fuel exhaustion, orbit challenges, radar and restart logic, replay source IDs, excerpt fidelity and annotation coverage.

For a Chrome smoke test, open a fresh production build and check these interactions.

* Start with assist on. Coast until about 26 m, pitch left 9° until horizontal speed falls to 0.8 m/s, then level. Expect a safe touchdown. Replay without assist and cut power to see a crash.
* From a fresh orbit, try 45 m/s retrograde at periapsis for a circle, 19 m/s retrograde at apoapsis for a low pass, or 640 m/s prograde at periapsis for escape. Reset between trials and check undo after a radial burn.
* Select all 13 lamps and 19 keys, then try V35E. Only the live keyboard link should start yaAGC.
* Add five orbit math jobs for 1201. After recovery, switch to SLEW for 1202. Check both protected jobs return.
* In Code Tour, search for `VAC5USE`, restrict to Eagle and Executive & Alarms, then try the full file and next match. Check both highlighted comment links after the hash changes. Verify the About downloads and local notices from the same origin.

## Verification and offline packaging

Run `npm run test:computers` with Node 22.12+ for both real ropes, every guided key sequence from startup and in succession, lamp flashing, signed entry, CLR, KEY REL, PRO, error recovery, reset, all five guided alarms and the landing phases. Then run `npm run build` and serve the full output. Check Journey chapters 1, 2, 6 and 7, craft changes during input, keyboard and touch, blocked audio, pause, restart, source links and mobile widths. A fresh Journey load should request neither the source bundle nor emulator assets. Check that the worker exits when leaving live mode.

## Pass 5 desktop packaging

Electron opens `apollo://explorer/` in a sandboxed window with the standard macOS title bar. The main process registers a secure, standard scheme before readiness. `electron/protocol.cjs` serves only the built index and files in the four flat asset directories under `dist/`. The same URLs work inside the packaged app archive. The content security policy permits local modules, workers and WebAssembly. The session blocks outgoing network requests. Explicit HTTP(S) reference links open in the system browser. License and source links download locally.

The isolated preload exposes a subscription to Navigate menu commands. The renderer validates the page and uses the same hash destinations as the header, preserving the current chapter. A view failure leaves the header usable. Vite bundles all renderer dependencies, so npm packages are development dependencies. The archive contains only `dist/`, `electron/` and package metadata. The SVG master and 1024-pixel PNG live in `build/`. Generated packages go in ignored `release/`.

After `npm run build`, use `npm start` or `npm run test:electron`. On headless Linux with Xvfb, use `xvfb-run -a npm run test:electron -- --use-angle=swiftshader --enable-unsafe-swiftshader` for software WebGL in the test process. The smoke test exercises the real menu callbacks, both workers, WebGL, the toys, the listing index and local downloads. It checks for failed resources, renderer errors and network requests. Set `APOLLO_ARCHIVE` to an absolute path to a built app.asar to test the packaged code and assets.

The macOS workflow builds both architectures on Apple silicon. Electron Builder applies an ad hoc signature after merging the executables. This satisfies the [Apple silicon code signature requirement](https://developer.apple.com/documentation/macos-release-notes/macos-big-sur-11_0_1-universal-apps-release-notes/) without a developer certificate. It does not identify the developer or notarize the app. The workflow verifies and mounts the finished disk image read-only, checks both architectures and the signatures, runs the packaged executable in Node mode, then tests the mounted archive with the installed Electron runtime. Manual builds upload artifacts. Tag pushes also create or update a release. No signing credentials or publishing tokens beyond the workflow’s built-in GitHub token are required.

## Inside the Computer

`#/computer` opens the Block II cutaway. Select a module with `?part=rope`, `erasable`, `clock`, `logic`, `power`, `interface` or `wiring`. Use `?view=read`, `weave`, `erasable` or `flow` for a lesson. The loom passes a five-digit octal word to the reader with `&word=01202`. Each route accepts `&chapter=1`.

`src/computer/lessons.ts` holds the sense-wire convention, odd parity, bit order, step captions and example register values. The display path uses Luminary099/T4RUPT_PROGRAM.agc lines 84–89 with a pending PROG lamp request. The six instructions in the binary are checked independently of the excerpt line numbers by `npm run test:computer`. The animation is a slowed illustration of selected transfers, independent of the live computer. See About for the hardware sources.

`scene.ts` owns one WebGL 2 canvas, orbit controls, hit testing, projected labels and frame scheduling for all five views. Hardware and memory are procedural. The camera moves into a cartridge before switching scale. In a browser with WebGL disabled the same React controls, word encoder, captions and Code Tour links remain available. The Electron smoke test exercises both cases according to runtime capability.
