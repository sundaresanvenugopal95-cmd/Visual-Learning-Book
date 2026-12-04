import { cn } from '@/lib/cn'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className={cn('h-8 w-8', className)}
      fill="none"
      aria-hidden
    >
      <rect x="2" y="3" width="36" height="34" rx="9" fill="currentColor" opacity="0.1" />
      <path
        d="M11 10.5c3.4-.9 6.4-.2 9 2v17c-2.6-2.2-5.6-2.9-9-2V10.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M29 10.5c-3.4-.9-6.4-.2-9 2v17c2.6-2.2 5.6-2.9 9-2V10.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M20 12.5v17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="20" cy="8" r="1.2" fill="currentColor" />
    </svg>
  )
}
