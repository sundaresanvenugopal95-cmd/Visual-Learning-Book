import { ArrowRight } from 'lucide-react'
import { Dialog } from '@/components/ui/Dialog'
import { BookCoverArt } from './BookCoverArt'
import type { BookSummary } from '@/models/types'

export function BookPickerDialog({
  open,
  onClose,
  books,
  title,
  description,
  onSelect,
}: {
  open: boolean
  onClose: () => void
  books: BookSummary[]
  title: string
  description: string
  onSelect: (summary: BookSummary) => void
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title} description={description} size="md">
      <div className="grid gap-2 sm:grid-cols-2">
        {books.map((summary) => (
          <button
            key={summary.book.id}
            type="button"
            onClick={() => onSelect(summary)}
            className="group flex items-center gap-3 rounded-2xl border border-transparent bg-paper-50/70 p-3 text-left transition hover:border-ink/10 hover:bg-paper-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-400"
          >
            <div className="w-11 shrink-0">
              <BookCoverArt
                book={summary.book}
                dayCount={summary.document.totalDays}
                variant="card"
              />
            </div>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-1 font-serif text-[15px] font-medium leading-tight text-ink">
                {summary.book.title}
              </span>
              <span className="mt-1 block font-sans text-[10.5px] font-medium text-ink-muted">
                {summary.document.totalDays} {summary.document.totalDays === 1 ? 'day' : 'days'} ·{' '}
                {summary.document.totalPages} {summary.document.totalPages === 1 ? 'page' : 'pages'}
              </span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-ink-faint transition group-hover:translate-x-0.5 group-hover:text-ink" />
          </button>
        ))}
      </div>
    </Dialog>
  )
}
