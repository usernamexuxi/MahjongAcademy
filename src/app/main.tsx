import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/tokens.css'
import '../styles/global.css'
import { App } from './App'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('#root 요소가 index.html 에 없다')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
