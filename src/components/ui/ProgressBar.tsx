import { cn } from '@/lib/cn'

export function ProgressBar({
  value,
  className,
  tone = 'clay',
  label,
}: {
  value: number
  className?: string
  tone?: 'clay' | 'ink' | 'light'
  label?: string
}) {
  const clamped = Math.min(100, Math.max(0, value))
  const tones = {
    clay: 'bg-clay-400',
    ink: 'bg-ink',
    light: 'bg-paper-200',
  }
  return (
    <div
      className={cn('h-1 overflow-hidden rounded-full bg-ink/8', className)}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      aria-label={label ?? 'Progress'}
    >
      <div
        className={cn('h-full rounded-full transition-[width] duration-500 ease-out-expo', tones[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}
