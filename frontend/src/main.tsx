import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import { BrowserRouter } from 'react-router-dom'
import { SessionProvider } from './hooks/useSession'
// Load page styles before editorial overrides to preserve the shared CSS cascade.
import './styles/global.css'
import './pages/home/hero.css'
import './styles/centre.css'
import './pages/about/about.css'
import './styles/portfolio.css'
import './pages/activities/activities.css'
import './pages/activities/activityDirectory.css'
import './pages/contact/contact.css'
import './styles/editorial.css'
import './styles/inner-bands.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <SessionProvider>
        <App />
      </SessionProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
