const { app, BrowserWindow, Menu, shell } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

// dist 를 file:// 로 바로 연다. 실측(Electron 45)으로 AI 의 module Web Worker 가 file:// 에서도 돌아
// 자체 스킴(protocol.handle)까지 둘 이유가 없었다. 서비스 워커는 앱 쪽에서 웹 주소일 때만 등록한다.
const INDEX_FILE = path.join(__dirname, '..', 'dist', 'index.html')
const INDEX_URL = pathToFileURL(INDEX_FILE).href

function isAllowedExternalUrl(url) {
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 768,
    autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'dist', 'icons', 'icon-512.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  })
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  // 화면 전환은 주소를 바꾸지 않으므로(router.ts) index.html 밖으로의 이동은 전부 막는다.
  window.webContents.on('will-navigate', (event, url) => {
    if (url !== INDEX_URL) event.preventDefault()
  })
  void window.loadFile(INDEX_FILE)
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null)
  createWindow()
})

app.on('window-all-closed', () => app.quit())
