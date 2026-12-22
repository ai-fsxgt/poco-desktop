import { join } from 'node:path'
import { app, BrowserWindow } from 'electron'

const devIcon = app.isPackaged ? undefined : join(app.getAppPath(), 'build/icon.png')

function createWindow() {
  const window = new BrowserWindow({
    width: 1080,
    height: 720,
    minWidth: 640,
    minHeight: 480,
    show: false,
    backgroundColor: '#f6f9ff',
    autoHideMenuBar: true,
    icon: devIcon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => event.preventDefault())
  window.once('ready-to-show', () => window.show())

  const devURL = process.env.ELECTRON_RENDERER_URL
  if (!app.isPackaged && devURL) {
    return window.loadURL(devURL)
  }
  return window.loadFile(join(__dirname, '../renderer/index.html'))
}

app.whenReady().then(async () => {
  if (process.platform === 'win32') {
    app.setAppUserModelId('io.github.ai-fsxgt.poco-desktop')
  }
  if (devIcon) app.dock?.setIcon(devIcon)

  await createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) return createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
