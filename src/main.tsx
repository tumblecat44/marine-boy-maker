import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { Ppt } from './Ppt'
import './styles.css'

const isPpt = window.location.pathname.replace(/\/$/, '') === '/ppt'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isPpt ? <Ppt /> : <App />}
  </StrictMode>,
)
