# Apollo 11 Explorer

Follow Apollo 11 from launch to splashdown, operate the guidance computers on Columbia and Eagle, and search 175 original flight software listings. Try a lunar landing or change an orbit in the four hands-on activities. The desktop app works offline, including the 3D replay, fonts, photographs and code. Optional references open in your browser.

## Install on a Mac

1. Open **Releases** on this repository’s GitHub page and download the latest `Apollo-11-Explorer-<version>-universal.dmg`. The same download works on Apple silicon and Intel Macs.
2. Open the disk image, drag **Apollo 11 Explorer** into **Applications**, then eject the image.
3. Launch the app from Applications. This build is unsigned and has no Apple notarization. Only proceed if you trust the download. If prompted, right-click **Apollo 11 Explorer.app** and choose **Open**. If macOS still blocks it, try opening it once, then go to **System Settings → Privacy & Security → Open Anyway** and confirm **Open**. See [Apple’s guidance](https://support.apple.com/en-us/102445).

Use **⌘1** through **⌘6** to switch between Journey, Computers, Moon & Orbits, Toys, Code Tour and About & Credits.

## Run locally

Use Node.js 22.12 or newer and npm. Installation and the first Electron runtime download need internet access.

```sh
npm ci
npm run build
npm start
```

For browser development, use `npm run dev`. Rebuild after renderer changes before launching Electron. Run `npm run test:computers`, `npm run test:orbits`, `npm run test:toys` and, with a display and a current build, `npm run test:electron`.

On macOS, `npm run dist:mac` builds the universal DMG in `release/`. The **Build macOS DMG** workflow also produces a downloadable artifact on manual runs. Pushing a `v*` tag publishes the DMG to a GitHub Release. The filename uses the version in `package.json`.

## What runs on the computer?

**Computers → Live** emulates the Apollo Guidance Computer processor with yaAGC in WebAssembly. Key presses reach reconstructed builds of the original Comanche055 and Luminary099 programs, which drive the display and lamps. The emulator has no spacecraft sensors attached.

The guided alarm and landing lessons, flight replay and toys use simplified simulations. Their controls and physics run independently of the flight software.

## Credits and licenses

MIT Instrumentation Laboratory wrote the flight software. [Chris Garry’s Apollo-11 archive](https://github.com/chrislgarry/Apollo-11) supplies the public-domain transcriptions. [Virtual AGC](https://www.ibiblio.org/apollo/) and [webAGC](https://github.com/michaelfranzl/webAGC) supply the executable programs and yaAGC. The app includes the [GPL v2 license](public/yaagc/COPYING) and [corresponding emulator source](public/yaagc/source.tar.gz) for yaAGC, licensed under GPL-2.0-or-later.

NASA supplied the mission references and photographs. This independent project has no NASA endorsement. See **About & Credits** for image details, [local library and font notices](public/notices/) and source links. Electron uses the MIT license. [Architecture](ARCHITECTURE.md) documents revisions, provenance and verification.
