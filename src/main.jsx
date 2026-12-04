import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './styles/tokens.css'
import './styles/base.css'
import App from './App.jsx'

registerSW({ immediate: true })

// El panel de administración se carga aparte para no pesar en el catálogo.
// eslint-disable-next-line react-refresh/only-export-components
const Admin = lazy(() => import('./admin/Admin.jsx'))
const esAdmin = /^\/admin\/?$/.test(window.location.pathname)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {esAdmin ? (
      <Suspense fallback={null}>
        <Admin />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
