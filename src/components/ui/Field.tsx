import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'

const controlClasses =
  'w-full rounded-xl border border-ink/15 bg-paper-50/80 px-3.5 py-2.5 font-sans text-[14px] text-ink shadow-[0_1px_0_rgba(255,255,255,.5)_inset] outline-none transition placeholder:text-ink-faint focus:border-clay-400 focus:bg-paper-50 focus:ring-2 focus:ring-clay-200 disabled:opacity-50'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(controlClasses, className)} {...props} />
  },
)

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return <textarea ref={ref} className={cn(controlClasses, 'min-h-24 resize-y', className)} {...props} />
})

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, children, ...props }, ref) {
  return (
    <div className="relative">
      <select
        ref={ref}
        className={cn(controlClasses, 'appearance-none pr-10', className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
        aria-hidden
      />
    </div>
  )
})

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label
        htmlFor={htmlFor}
        className="flex items-baseline justify-between gap-3 font-sans text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-muted"
      >
        <span>{label}</span>
        {hint ? <span className="font-medium normal-case tracking-normal text-ink-faint">{hint}</span> : null}
      </label>
      {children}
      {error ? (
        <p role="alert" className="font-sans text-[12px] font-medium text-[#9c3c34]">
          {error}
        </p>
      ) : null}
    </div>
  )
}
