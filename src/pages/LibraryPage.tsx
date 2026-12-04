import { useMemo, useState } from 'react'
import { BookPlus, LibraryBig, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { BookCard, BookCardSkeleton } from '@/components/books/BookCard'
import { BookFormModal } from '@/components/books/BookFormModal'
import { useDashboardData } from '@/hooks/useBookData'
import { cn } from '@/lib/cn'

type Filter = 'all' | 'reading' | 'not-started' | 'finished'

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: 'all', label: 'All books' },
  { id: 'reading', label: 'In progress' },
  { id: 'not-started', label: 'Not started' },
  { id: 'finished', label: 'Finished' },
]

export function LibraryPage() {
  const data = useDashboardData()
  const [createOpen, setCreateOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const filtered = useMemo(() => {
    if (!data) return []
    const query = search.trim().toLowerCase()
    return data.summaries
      .filter((summary) => {
        if (!query) return true
        return (
          summary.book.title.toLowerCase().includes(query) ||
          summary.book.description.toLowerCase().includes(query)
        )
      })
      .filter((summary) => {
        if (filter === 'reading') return summary.percent > 0 && summary.percent < 100
        if (filter === 'not-started') return summary.percent === 0
        if (filter === 'finished') {
          return summary.document.totalPages > 0 && summary.percent >= 100
        }
        return true
      })
      .sort((a, b) => b.book.updatedAt.localeCompare(a.book.updatedAt))
  }, [data, search, filter])

  return (
    <div className="mx-auto w-full max-w-[1360px] px-5 pt-9 sm:px-7 sm:pt-12">
      <header className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.26em] text-clay-500">
            The library
          </p>
          <h1 className="mt-2 font-serif text-[clamp(38px,5vw,58px)] font-medium leading-none tracking-[-0.04em] text-ink">
            Your bookshelf
          </h1>
          <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-ink-muted">
            Every book is a journey. Add days, arrange images, and let the pages number themselves.
          </p>
        </div>
        <Button size="lg" onClick={() => setCreateOpen(true)}>
          <BookPlus className="h-4 w-4" /> New book
        </Button>
      </header>

      <div className="mt-8 flex flex-col gap-3 border-b border-ink/8 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              aria-pressed={filter === item.id}
              className={cn(
                'shrink-0 rounded-full px-3.5 py-2 font-sans text-[11.5px] font-semibold transition',
                filter === item.id
                  ? 'bg-ink text-paper-50'
                  : 'text-ink-muted hover:bg-ink/5 hover:text-ink',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
            aria-hidden
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your books…"
            aria-label="Search books"
            className="h-10 w-full rounded-full border border-ink/12 bg-paper-50/60 pl-10 pr-9 font-sans text-[12.5px] text-ink outline-none transition placeholder:text-ink-faint focus:border-clay-300 focus:bg-paper-50 focus:ring-2 focus:ring-clay-200"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-faint transition hover:bg-ink/5 hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {!data ? (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 8 }).map((_, index) => (
            <BookCardSkeleton key={index} />
          ))}
        </div>
      ) : data.summaries.length === 0 ? (
        <EmptyState
          className="mt-10"
          icon={LibraryBig}
          title="Your shelf is waiting"
          description="Create your first learning book, then add days and images. The book builds itself as you go."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <BookPlus className="h-4 w-4" /> Create a book
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          className="mt-10"
          icon={Search}
          title="No books found"
          description="Try a different search term or filter. Your books are still safe on the shelf."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('')
                setFilter('all')
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          <p className="mt-5 font-sans text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
            {filtered.length} {filtered.length === 1 ? 'book' : 'books'}
          </p>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filtered.map((summary, index) => (
              <BookCard key={summary.book.id} summary={summary} priority={index < 4} />
            ))}
          </div>
        </>
      )}

      <BookFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  )
}
