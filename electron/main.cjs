const { app, BrowserWindow, Menu, nativeTheme, protocol, session, shell } = require('electron')
const path = require('node:path')
const { origin, serve } = require('./protocol.cjs')

app.setName('Apollo 11 Explorer')
protocol.registerSchemesAsPrivileged([{
  scheme: 'apollo',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
}])

let mainWindow

function openReference(url) {
  const link = URL.parse(url)
  if (link && ['https:', 'http:'].includes(link.protocol)) {
    void shell.openExternal(link.href).catch(error => console.warn('Cannot open reference', error))
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1380, height: 880, minWidth: 960, minHeight: 680,
    title: app.name, backgroundColor: '#060a0f', show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  })
  mainWindow = win
  win.once('closed', () => { mainWindow = null })
  win.once('ready-to-show', () => win.show())
  win.webContents.setWindowOpenHandler(({ url }) => {
    openReference(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', event => {
    event.preventDefault()
    openReference(event.url)
  })
  void win.loadURL(origin)
  return win
}

function navigate(page) {
  const win = mainWindow ?? createWindow()
  if (win.isMinimized()) win.restore()
  win.focus()
  const send = () => win.webContents.send('navigate', page)
  if (win.webContents.isLoadingMainFrame()) win.webContents.once('did-finish-load', send)
  else send()
}

function applicationMenu() {
  const pages = [
    ['journey', 'Journey'], ['computers', 'Computers'], ['orbits', 'Moon & Orbits'],
    ['toys', 'Toys'], ['code', 'Code Tour'], ['about', 'About & Credits'], ['computer', 'Inside the Computer'],
  ]
  const separator = { type: 'separator' }
  const about = { label: 'About ' + app.name, click: () => app.showAboutPanel() }
  const mac = process.platform === 'darwin'
  return Menu.buildFromTemplate([
    ...(mac ? [{ label: app.name, submenu: [
      about, separator, { role: 'services' }, separator,
      { role: 'hide' }, { role: 'hideOthers' }, { role: 'unhide' }, separator, { role: 'quit' },
    ] }] : []),
    { label: 'Edit', submenu: [
      { role: 'undo' }, { role: 'redo' }, separator, { role: 'cut' },
      { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
    ] },
    { label: 'Navigate', submenu: pages.map(([page, label], index) => ({
      id: page, label: mac ? label : label.replace('&', '&&'),
      accelerator: 'CmdOrCtrl+' + (index + 1), click: () => navigate(page),
    })) },
    { label: 'View', submenu: [
      { role: 'reload' }, separator, { role: 'resetZoom' }, { role: 'zoomIn' },
      { role: 'zoomOut' }, separator, { role: 'togglefullscreen' },
    ] },
    { role: 'windowMenu', submenu: [
      { role: 'minimize' }, { role: 'zoom' }, separator, { role: 'close' },
    ] },
    { role: 'help', submenu: [
      { label: mac ? 'Emulation & Credits' : 'Emulation && Credits', click: () => navigate('about') },
      about,
    ] },
  ])
}

app.whenReady().then(() => {
  nativeTheme.themeSource = 'dark'
  protocol.handle('apollo', serve)
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, respond) => respond(false))
  session.defaultSession.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
    (_details, respond) => respond({ cancel: true }),
  )
  Menu.setApplicationMenu(applicationMenu())
  createWindow()
  app.on('activate', () => { if (!mainWindow) createWindow() })
})

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
