import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/tokens.css'
import '../styles/global.css'
import { App } from './App'
import { isServedOverWeb, registerServiceWorker } from './registerServiceWorker'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('#root 요소가 index.html 에 없다')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// 개발 서버에서 서비스 워커가 옛 파일을 내주면 고친 코드가 안 보이므로 배포 빌드에서만 등록한다.
if (import.meta.env.PROD && isServedOverWeb(window.location.protocol)) {
  window.addEventListener('load', () => {
    void registerServiceWorker(navigator.serviceWorker, import.meta.env.BASE_URL)
  })
}
