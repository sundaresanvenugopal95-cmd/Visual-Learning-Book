import { useEffect, useState, type ReactNode } from 'react'
import { isNativePlatform } from '@/lib/platform'
import { seedLibraryOnce } from '@/services/seed'

interface SeedGateProps {
  children: ReactNode
}

interface SeedState {
  done: boolean
  label: string
  percent: number
}

export function SeedGate({ children }: SeedGateProps) {
  const [state, setState] = useState<SeedState>(() => ({
    done: !isNativePlatform(),
    label: 'Preparing your library…',
    percent: 0,
  }))

  useEffect(() => {
    let cancelled = false

    void seedLibraryOnce({
      onProgress: (progress) => {
        if (cancelled) return
        setState({
          done: false,
          label: progress.label,
          percent:
            progress.total > 0
              ? Math.min(100, Math.round((progress.completed / progress.total) * 100))
              : 0,
        })
      },
    })
      .catch((error) => {
        console.error('Could not prepare the preloaded library.', error)
      })
      .finally(() => {
        if (!cancelled) setState({ done: true, label: 'Opening your library…', percent: 100 })
      })

    return () => {
      cancelled = true
    }
  }, [])

  if (state.done) return <>{children}</>

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-paper-100 px-6 text-center">
      <div className="relative flex h-12 w-12 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-clay-200/50" />
        <span className="relative h-8 w-8 animate-spin rounded-full border-2 border-clay-400 border-t-transparent" />
      </div>
      <div>
        <p className="font-serif text-lg italic text-ink-muted">{state.label}</p>
        <div className="mx-auto mt-3 h-1.5 w-56 overflow-hidden rounded-full bg-ink/10">
          <div
            className="h-full rounded-full bg-clay-500 transition-[width] duration-300"
            style={{ width: `${state.percent}%` }}
          />
        </div>
        <p className="mt-2 font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-ink-faint">
          One-time setup · {state.percent}%
        </p>
      </div>
    </div>
  )
}
