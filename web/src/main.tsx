import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import Curtain from './components/Curtain'
import './styles/fonts.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/app.css'
import './components/Chrome.css'
import './components/primitives.css'

// GitHub Pages sends deep links through 404.html, which parks the real path here
const parked = sessionStorage.getItem('xandy:redirect')
if (parked && parked.startsWith('/') && !parked.startsWith('//')) {
  sessionStorage.removeItem('xandy:redirect')
  window.history.replaceState(null, '', parked)
}

document.documentElement.classList.add('js-reveal')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Curtain />
      <App />
    </BrowserRouter>
  </StrictMode>,
)
