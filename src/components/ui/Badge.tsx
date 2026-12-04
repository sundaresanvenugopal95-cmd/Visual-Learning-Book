import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: 'neutral' | 'clay' | 'forest' | 'paper'
  className?: string
}) {
  const tones = {
    neutral: 'bg-ink/6 text-ink-soft',
    clay: 'bg-clay-100 text-clay-700',
    forest: 'bg-forest-100 text-forest-700',
    paper: 'bg-paper-50/80 text-ink-soft border border-ink/10',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-sans text-[10.5px] font-bold uppercase tracking-[0.12em]',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
