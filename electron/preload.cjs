const { contextBridge, ipcRenderer } = require('electron')

// A menu command can reopen the Mac window before React has mounted.
let pending
let navigate
ipcRenderer.on('navigate', (_event, page) => {
  if (navigate) navigate(page)
  else pending = page
})

contextBridge.exposeInMainWorld('apollo', {
  onNavigate(callback) {
    navigate = callback
    if (pending) callback(pending)
    pending = undefined
    return () => { navigate = undefined }
  },
})
