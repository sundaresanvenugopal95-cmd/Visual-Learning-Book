import { RouterProvider } from 'react-router-dom'
import { ConfirmProvider } from '@/context/ConfirmContext'
import { ToastProvider } from '@/context/ToastContext'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'
import { SeedGate } from '@/components/SeedGate'
import { router } from '@/router'

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <ConfirmProvider>
          <SeedGate>
            <RouterProvider router={router} />
          </SeedGate>
        </ConfirmProvider>
      </ToastProvider>
    </ErrorBoundary>
  )
}
