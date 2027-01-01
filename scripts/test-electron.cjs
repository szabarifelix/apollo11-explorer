const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
const { app, Menu, session } = require('electron')

const errors = []
const assets = new Set()

app.on('web-contents-created', (_event, contents) => {
  contents.on('console-message', ({ level, message }) => {
    if (level === 'error') errors.push(message)
  })
  contents.on('preload-error', (_event, _path, error) => errors.push(error.message))
  contents.on('render-process-gone', (_event, details) => errors.push(details.reason))
})

app.whenReady().then(() => {
  const requests = session.defaultSession.webRequest
  requests.onCompleted(({ url, statusCode }) => {
    if (/^(https?|wss?):/.test(url) || statusCode >= 400) errors.push(url)
    if (url.startsWith('apollo:')) assets.add(new URL(url).pathname)
  })
  requests.onErrorOccurred(({ url, error }) => errors.push(error + ' ' + url))
})

async function smoke(win) {
  const evaluate = expression => win.webContents.executeJavaScript(expression)
  async function until(expression) {
    for (let n = 0; n < 200; n++) {
      if (errors.length) assert.fail(errors.join('\n'))
      if (typeof expression === 'function' ? expression() : await evaluate(`Boolean(${expression})`)) return
      await delay(75)
    }
    assert.fail('Timed out waiting for ' + expression + ' at ' + win.webContents.getURL())
  }
  const visible = selector => until(`document.querySelector('${selector}')`)
  const click = selector => evaluate(`document.querySelector('${selector}').click()`)
  function menu(id) {
    Menu.getApplicationMenu().getMenuItemById(id).click()
  }

  await visible('.hero')
  for (const [index, id] of ['journey', 'computers', 'orbits', 'toys', 'code', 'about'].entries()) {
    assert.equal(Menu.getApplicationMenu().getMenuItemById(id).accelerator, 'CmdOrCtrl+' + (index + 1))
  }
  assert.ok(await evaluate("isSecureContext && !window.require && !window.process && !!window.apollo"))
  assert(![...assets].some(path => /yaagc\/|listings-|three-(core|renderer)-|regolith-|blue-marble-/.test(path)))
  await click('a[href="#/journey/6"]')
  await visible('#chapters li:nth-child(6) [aria-current]')
  await click('.glossary-btn')
  await visible('dialog[open]')
  await until('document.activeElement.matches(\'input[aria-label="Search glossary"]\')')
  menu('computers')
  await visible('[aria-label="NOUN 36"]')
  assert.equal(await evaluate('location.hash'), '#/computers?chapter=6')
  assert.equal(await evaluate('!!document.querySelector("dialog[open]")'), false)
  // Pointer entry followed by the physical Enter key must submit the verb.
  win.show()
  win.focus()
  win.webContents.focus()
  await evaluate("document.querySelector('.keypad').scrollIntoView({block:'center'})")
  await evaluate(`(() => {
    window.__dskyClicks = []
    window.__recordDskyClick = e => {
      const button = e.target.closest('.keypad [data-key]')
      if (button) window.__dskyClicks.push(button.dataset.key)
    }
    document.addEventListener('click', window.__recordDskyClick)
  })()`)
  let entered = ''
  for (const key of 'V35') {
    const point = await evaluate(`(() => {
      const rect = document.querySelector('[data-key="${key}"]').getBoundingClientRect()
      return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) }
    })()`)
    for (const type of ['mouseDown', 'mouseUp']) {
      win.webContents.sendInputEvent({ type, ...point, button: 'left', clickCount: 1 })
    }
    entered += key
    await until(`window.__dskyClicks.join('') === '${entered}'`)
  }
  await visible('[aria-label="VERB 35"]')
  // Use the browser input protocol so Enter behaves consistently on macOS and Linux.
  const input = win.webContents.debugger
  input.attach('1.3')
  try {
    await input.sendCommand('Input.dispatchKeyEvent', {
      type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13,
      nativeVirtualKeyCode: 13, text: '\r', unmodifiedText: '\r',
    })
    await input.sendCommand('Input.dispatchKeyEvent', {
      type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13,
      nativeVirtualKeyCode: 13,
    })
    await visible('[aria-label="PROG 88"]')
  } catch (error) {
    console.error('DSKY state', await evaluate(`JSON.stringify({
      clicks: window.__dskyClicks,
      active: document.activeElement && document.activeElement.outerHTML.slice(0, 240),
      display: [...document.querySelectorAll('.dsky .digits')].map(e => e.getAttribute('aria-label'))
    })`))
    throw error
  } finally {
    input.detach()
    await evaluate("document.removeEventListener('click', window.__recordDskyClick)")
  }
  await click('.craft a[href*="craft=lm"]')
  await visible('.craft a[href*="craft=lm"][aria-current]')
  await visible('[aria-label="NOUN 36"]')
  for (const file of ['worker.js', 'yaAGC.wasm', 'Comanche055.bin', 'Luminary099.bin']) {
    assert.ok(assets.has('/yaagc/' + file), file)
  }
  console.log('Both yaAGC workers reached the flight software clock.')

  menu('orbits')
  // Hosted CI runners can have no GPU. The app then shows its WebGL fallback,
  // which is acceptable there; a working WebGL 2 canvas is still required when WebGL is available.
  const webglAvailable = await evaluate("!!document.createElement('canvas').getContext('webgl2')")
  if (webglAvailable) {
    await until("document.querySelector('canvas')?.getContext('webgl2')?.drawingBufferWidth > 300")
    await until(() => ['three-core-', 'three-renderer-', 'regolith-', 'blue-marble-'].every(name =>
      [...assets].some(path => path.startsWith('/assets/' + name))))
    console.log('Three.js WebGL 2 scene and both maps loaded.')
  } else {
    await until("document.querySelector('.no-webgl')")
    await until(() => ['three-core-', 'three-renderer-'].every(name =>
      [...assets].some(path => path.startsWith('/assets/' + name))))
    console.log('WebGL 2 unavailable on this machine; orbits view showed its fallback and the timeline stayed usable.')
  }

  menu('toys')
  await visible('.flight-screen canvas')
  for (const [id, selector] of [['orbit', '.orbit-plot'], ['dsky-explorer', '.explorer .dsky'], ['overload', '.overload .queue']]) {
    await click(`.toy-top a[href*="toy=${id}"]`)
    await visible(selector)
  }
  menu('code')
  await until(`document.querySelector('.library-tabs')?.textContent.includes('Files · 175')`)
  await click('.library-tabs button:last-child')
  await until("document.querySelectorAll('.library-list button').length === 175")
  await evaluate("document.querySelector('input[type=search]').focus()")
  await win.webContents.insertText('VAC5USE')
  await visible('.reset-search')
  await visible('.library-tabs button:last-child[aria-pressed="true"]')
  await until("document.querySelector('.library-list')?.textContent.includes('matching line')")
  await until("document.querySelector('.listing mark')?.textContent === 'VAC5USE'")
  const firstFile = await evaluate("document.querySelector('.file-title').textContent")
  await click('[aria-label="Next match"]')
  await until(`document.querySelector('.file-title').textContent !== ${JSON.stringify(firstFile)}`)
  await click('[aria-label="Previous match"]')
  await until(`document.querySelector('.file-title').textContent === ${JSON.stringify(firstFile)}`)
  console.log('Four toys, all 175 files and full-text search passed.')

  menu('about')
  await visible('.credits')
  assert.ok(await evaluate(`[...document.querySelectorAll('main a[href^="#/"]')].every(a => a.hash.includes('chapter=6'))`))
  assert.ok(await evaluate(`Promise.all(Array.from(document.querySelectorAll('a[download]'), async a => {
    const response = await fetch(a.href)
    return response.ok && (await response.blob()).size > 0
  })).then(results => results.length === 13 && results.every(Boolean))`))
  const downloads = []
  session.defaultSession.on('will-download', (event, item) => {
    downloads.push(item.getFilename())
    event.preventDefault()
  })
  await click('a[download][href$="apollo-11.txt"]')
  await click('a[download][href$="source.tar.gz"]')
  await until(() => downloads.length === 2)
  assert.deepEqual(downloads.sort(), ['apollo-11.txt', 'source.tar.gz'])
  menu('journey')
  await visible('.hero')
  assert.equal(await evaluate('location.hash'), '#/journey/6')
  assert.deepEqual(errors, [])
  console.log(`All six menu routes passed. ${assets.size} local resources, zero external requests or console errors.`)
}

const timeout = setTimeout(() => {
  console.error('Electron smoke test timed out', errors)
  app.exit(1)
}, 60000)
app.once('browser-window-created', (_event, win) => {
  win.webContents.once('did-finish-load', () => {
    smoke(win).then(() => {
      clearTimeout(timeout)
      app.exit(0)
    }).catch(error => {
      console.error(error, errors)
      app.exit(1)
    })
  })
})
require(process.env.APOLLO_ARCHIVE ?? '../electron/main.cjs')
