import { join } from 'node:path'
import { app, BrowserWindow, Menu, screen, Tray } from 'electron'
import trayIconMac from '../../resources/trayTemplate.png?asset'
import trayIconWin from '../../resources/tray.png?asset'

const devIcon = app.isPackaged ? undefined : join(app.getAppPath(), 'build/icon.png')

// Keep a reference so the tray icon is not garbage collected.
let tray: Tray | undefined
let isQuitting = false

function createWindow() {
  const workArea = screen.getPrimaryDisplay().workAreaSize
  const window = new BrowserWindow({
    width: Math.round(workArea.width * 0.8),
    height: Math.round(workArea.height * 0.9),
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

  // Closing the window only hides it; the app keeps running in the tray.
  window.on('close', (event) => {
    if (isQuitting) return
    event.preventDefault()
    window.hide()
  })

  const devURL = process.env.ELECTRON_RENDERER_URL
  if (!app.isPackaged && devURL) {
    void window.loadURL(devURL)
  } else {
    void window.loadFile(join(__dirname, '../renderer/index.html'))
  }
  return window
}

function showWindow(window: BrowserWindow) {
  if (window.isMinimized()) window.restore()
  window.show()
  window.focus()
}

function createTray(window: BrowserWindow) {
  tray = new Tray(process.platform === 'darwin' ? trayIconMac : trayIconWin)
  tray.setToolTip('Poco Desktop')
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: '打开 Poco Desktop', click: () => showWindow(window) },
    { type: 'separator' },
    { label: '退出', click: () => app.quit() }
  ]))
  if (process.platform === 'win32') {
    tray.on('click', () => showWindow(window))
  }
}

// Only the installed app is limited to one instance. In development the lock would
// block the restart triggered by `electron-vite dev --watch`.
if (app.isPackaged && !app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('before-quit', () => {
    isQuitting = true
  })

  app.whenReady().then(() => {
    if (process.platform === 'win32') {
      app.setAppUserModelId('io.github.ai-fsxgt.poco-desktop')
    }
    if (!app.isPackaged) app.dock?.setIcon(join(app.getAppPath(), 'build/icon-mac.png'))

    const window = createWindow()
    createTray(window)
    app.on('second-instance', () => showWindow(window))
    app.on('activate', () => showWindow(window))
  })
}
