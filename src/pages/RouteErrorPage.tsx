import { isRouteErrorResponse, useRouteError } from 'react-router-dom'
import { AlertTriangle, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export function RouteErrorPage() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? `${error.status} · ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'An unknown error occurred.'

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-paper-100 px-6">
      <div className="w-full max-w-md rounded-[28px] border border-ink/10 bg-paper-50 p-8 text-center shadow-paper">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-clay-100 text-clay-600">
          <AlertTriangle className="h-6 w-6" aria-hidden />
        </div>
        <h1 className="font-serif text-3xl font-medium tracking-[-0.02em] text-ink">
          This page could not be opened.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">{message}</p>
        <Button className="mt-6" onClick={() => window.location.reload()}>
          Reload app
        </Button>
        <Button variant="ghost" className="mt-2" onClick={() => window.location.assign('/#/')}>
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Button>
      </div>
    </div>
  )
}
