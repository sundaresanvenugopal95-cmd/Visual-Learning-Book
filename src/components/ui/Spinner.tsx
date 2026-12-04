import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'

export function Spinner({ className, label = 'Loading' }: { className?: string; label?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-ink-muted', className)} role="status">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export function PageLoader({ label = 'Opening your library…' }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
      <div className="relative flex h-12 w-12 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-clay-200/50" />
        <span className="relative h-8 w-8 rounded-full border-2 border-clay-400 border-t-transparent animate-spin" />
      </div>
      <p className="font-serif text-lg italic text-ink-muted">{label}</p>
    </div>
  )
}
