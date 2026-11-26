import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { startPersistence, useKanban } from './store/useKanban'

document.documentElement.classList.toggle('dark', useKanban.getState().theme === 'dark')
startPersistence()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
