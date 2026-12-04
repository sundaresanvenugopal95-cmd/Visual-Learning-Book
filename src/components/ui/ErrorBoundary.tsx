import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { Button } from './Button'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Something unexpected happened.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Visual Learning Book error:', error, info.componentStack)
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-paper-100 px-6">
        <div className="w-full max-w-md rounded-[28px] border border-ink/10 bg-paper-50 p-8 text-center shadow-paper">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-clay-100 text-clay-600">
            <AlertTriangle className="h-6 w-6" aria-hidden />
          </div>
          <h1 className="font-serif text-3xl font-medium tracking-[-0.02em] text-ink">
            The page slipped.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Your library is stored safely on this device. Reload the app to continue reading.
          </p>
          <p className="mt-4 rounded-xl bg-ink/5 px-3 py-2 font-mono text-[11px] text-ink-muted">
            {this.state.message}
          </p>
          <Button className="mt-6" onClick={() => window.location.reload()}>
            <RotateCcw className="h-4 w-4" />
            Reload app
          </Button>
        </div>
      </div>
    )
  }
}
