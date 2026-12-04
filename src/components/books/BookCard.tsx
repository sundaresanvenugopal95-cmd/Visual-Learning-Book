import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import type { BookSummary } from '@/models/types'
import { formatPercent } from '@/lib/format'
import { formatRelative } from '@/lib/date'
import { cn } from '@/lib/cn'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { BookCoverArt } from './BookCoverArt'

export function BookCard({
  summary,
  className,
  priority = false,
}: {
  summary: BookSummary
  className?: string
  priority?: boolean
}) {
  const { book, document, percent, progress } = summary
  return (
    <Link
      to={`/books/${book.id}`}
      className={cn('group block min-w-0 outline-none', className)}
      aria-label={`Open ${book.title}`}
    >
      <div className="relative transition-transform duration-500 ease-out-expo group-hover:-translate-y-1.5 group-focus-visible:-translate-y-1.5">
        <BookCoverArt book={book} dayCount={document.totalDays} priority={priority} />
        <div className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-full border border-ink/10 bg-paper-50/90 text-ink opacity-0 shadow-sm backdrop-blur transition-all duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
          <ArrowUpRight className="h-3.5 w-3.5" />
        </div>
      </div>
      <div className="mt-3.5 px-0.5">
        <h3 className="line-clamp-1 font-serif text-[18px] font-medium leading-tight tracking-[-0.015em] text-ink">
          {book.title}
        </h3>
        <p className="mt-1 font-sans text-[11px] font-medium text-ink-muted">
          {document.totalDays} {document.totalDays === 1 ? 'day' : 'days'} ·{' '}
          {document.totalPages} {document.totalPages === 1 ? 'page' : 'pages'}
        </p>
        {progress ? (
          <div className="mt-2.5 flex items-center gap-2">
            <ProgressBar value={percent} className="flex-1" label={`${book.title} reading progress`} />
            <span className="font-sans text-[10px] font-semibold tabular-nums text-ink-faint">
              {formatPercent(percent)}
            </span>
          </div>
        ) : (
          <p className="mt-2.5 font-sans text-[10.5px] text-ink-faint">
            Not started · {formatRelative(book.updatedAt)}
          </p>
        )}
      </div>
    </Link>
  )
}

export function BookCardSkeleton() {
  return (
    <div>
      <div className="aspect-[3/4] animate-pulse rounded-[3px_10px_10px_3px] bg-paper-300/60" />
      <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-paper-300/60" />
      <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-paper-200" />
    </div>
  )
}
