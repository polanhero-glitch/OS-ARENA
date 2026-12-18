import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import '@fontsource-variable/archivo/wdth.css'
import './styles/tokens.css'
import './styles/app.css'
import { AuthProvider } from './app/AuthProvider'
import { ToastProvider } from './app/toast'
import { router } from './app/router'
import { PwaUpdatePrompt } from './app/PwaUpdatePrompt'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <AuthProvider>
        <RouterProvider router={router} />
        <PwaUpdatePrompt />
      </AuthProvider>
    </ToastProvider>
  </StrictMode>,
)
