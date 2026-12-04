import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  BookPlus,
  CalendarDays,
  Images,
  Layers3,
  Plus,
  Sparkles,
  Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { BookCard, BookCardSkeleton } from '@/components/books/BookCard'
import { BookCoverArt } from '@/components/books/BookCoverArt'
import { BookFormModal } from '@/components/books/BookFormModal'
import { BookPickerDialog } from '@/components/books/BookPickerDialog'
import { BackgroundThemePicker } from '@/components/ui/BackgroundThemePicker'
import { useDashboardData } from '@/hooks/useBookData'
import { formatPercent, formatNumber } from '@/lib/format'
import { formatRelative } from '@/lib/date'
import { getChapterForPage, getResumePage } from '@/models/bookDocument'
import type { BookSummary } from '@/models/types'
import { cn } from '@/lib/cn'

export function DashboardPage() {
  const data = useDashboardData()
  const navigate = useNavigate()
  const [createOpen, setCreateOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)

  const handleUpload = () => {
    if (!data || data.summaries.length === 0) {
      setCreateOpen(true)
      return
    }
    setPickerOpen(true)
  }

  if (!data) return <DashboardSkeleton />

  const { summaries, recentBooks, recentReads, stats } = data
  const primary = recentReads[0] ?? recentBooks[0] ?? null
  const heroBooks = recentBooks.slice(0, 3)

  return (
    <div className="mx-auto w-full max-w-[1360px] px-5 pt-8 sm:px-7 sm:pt-12">
      <section className="relative">
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_.85fr]">
          <div className="max-w-2xl animate-fade-up">
            <p className="flex items-center gap-2 font-sans text-[10px] font-bold uppercase tracking-[0.26em] text-clay-500">
              <span className="h-1.5 w-1.5 rounded-full bg-clay-400" />
              Your private learning library
            </p>
            <h1 className="mt-4 font-serif text-[clamp(42px,6.2vw,78px)] font-medium leading-[0.95] tracking-[-0.045em] text-ink">
              Every day,
              <br />
              <span className="italic text-clay-600">a new page.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[14.5px] leading-relaxed text-ink-soft/90 sm:text-[15.5px]">
              Turn the images from your learning journey into a beautifully bound digital textbook.
              One image, one page. Every chapter, remembered.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-2.5">
              <Button size="lg" onClick={() => setCreateOpen(true)}>
                <BookPlus className="h-4 w-4" /> Create a book
              </Button>
              {primary ? (
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => navigate(`/books/${primary.book.id}/read`)}
                >
                  <BookOpen className="h-4 w-4" />
                  {primary.progress && primary.progress.currentPage > 0 ? 'Continue reading' : 'Open book'}
                </Button>
              ) : null}
              <Button size="lg" variant="ghost" onClick={handleUpload}>
                <Upload className="h-4 w-4" /> Upload images
              </Button>
            </div>
          </div>

          <div className="relative hidden justify-center lg:flex" aria-hidden>
            <div className="absolute bottom-4 left-1/2 h-16 w-[340px] -translate-x-1/2 rounded-[50%] bg-ink/12 blur-2xl" />
            {heroBooks.length > 0 ? (
              <div className="relative h-[380px] w-[360px]">
                {heroBooks.map((summary, index) => {
                  const positions = [
                    'left-[86px] top-[24px] z-20 w-[190px] rotate-[-1.5deg]',
                    'left-[6px] top-[52px] z-10 w-[172px] rotate-[-8deg]',
                    'left-[188px] top-[58px] z-10 w-[166px] rotate-[7deg]',
                  ]
                  return (
                    <div
                      key={summary.book.id}
                      className={cn(
                        'absolute transition-transform duration-700 ease-out-expo hover:-translate-y-2',
                        positions[index],
                      )}
                    >
                      <BookCoverArt
                        book={summary.book}
                        dayCount={summary.document.totalDays}
                        priority
                        className="shadow-book-lg"
                      />
                    </div>
                  )
                })}
                <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/50 bg-paper-50/85 px-3.5 py-2 shadow-paper backdrop-blur">
                  <Sparkles className="h-3.5 w-3.5 text-clay-500" />
                  <span className="font-sans text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">
                    {formatNumber(stats.totalPages)} pages bound
                  </span>
                </div>
              </div>
            ) : (
              <div className="relative flex h-[360px] w-[300px] items-center justify-center rounded-[8px_20px_20px_8px] border border-ink/10 bg-gradient-to-br from-paper-200 to-paper-300 shadow-book">
                <div className="text-center text-ink-faint">
                  <BookOpen className="mx-auto h-10 w-10" strokeWidth={1.2} />
                  <p className="mt-3 font-serif text-xl italic">Your first book awaits</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="mt-10 animate-fade-up rounded-[24px] border border-ink/8 bg-paper-50/60 px-5 py-5 shadow-paper sm:mt-14 sm:px-7">
        <div className="grid grid-cols-2 gap-y-5 sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-ink/8">
          <Stat label="Books" value={formatNumber(stats.totalBooks)} icon={BookOpen} />
          <Stat label="Learning days" value={formatNumber(stats.totalDays)} icon={CalendarDays} />
          <Stat label="Images" value={formatNumber(stats.totalImages)} icon={Images} />
          <Stat label="Book pages" value={formatNumber(stats.totalPages)} icon={Layers3} />
          <Stat label="Days completed" value={formatNumber(stats.completedDays)} icon={Sparkles} />
          <div className="px-0 lg:px-5">
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink-faint">
              Overall progress
            </p>
            <p className="mt-1.5 font-serif text-[25px] font-medium leading-none text-ink">
              {formatPercent(stats.overallProgress)}
            </p>
            <ProgressBar value={stats.overallProgress} className="mt-2.5" label="Overall learning progress" />
          </div>
        </div>
      </section>

      <section className="mt-10 animate-fade-up rounded-[24px] border border-ink/8 bg-paper-50/60 px-5 py-5 shadow-paper sm:mt-14 sm:px-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl">
            <h2 className="font-serif text-[21px] font-medium tracking-[-0.02em] text-ink">
              Background themes
            </h2>
            <p className="mt-1 font-sans text-[12px] leading-relaxed text-ink-muted">
              Choose the app backdrop and the base tone for reader covers. Image pages tint
              themselves from the picture you uploaded.
            </p>
          </div>
          <BackgroundThemePicker className="w-full sm:w-auto" />
        </div>
      </section>

      {summaries.length === 0 ? (
        <section className="mt-12">
          <div className="grid gap-4 sm:grid-cols-3">
            <StepCard
              number="01"
              title="Create your first book"
              text="JavaScript, React, System Design — one book for each journey."
              icon={BookPlus}
            />
            <StepCard
              number="02"
              title="Add a learning day"
              text="Every day becomes a chapter, with a title and as many images as you need."
              icon={CalendarDays}
            />
            <StepCard
              number="03"
              title="Drop in your images"
              text="Your images become pages, in order, with a real page-turning reader."
              icon={Images}
            />
          </div>
          <div className="mt-8 flex justify-center">
            <Button size="lg" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" /> Begin your journey
            </Button>
          </div>
        </section>
      ) : (
        <>
          <section className="mt-12 grid gap-5 lg:grid-cols-[1.35fr_.65fr]">
            {primary ? <ContinueReadingCard summary={primary} /> : null}
            <div className="rounded-[24px] border border-ink/8 bg-paper-50/40 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-serif text-[21px] font-medium tracking-[-0.02em] text-ink">
                  Recently read
                </h2>
                <Link
                  to="/books"
                  className="font-sans text-[10.5px] font-bold uppercase tracking-[0.12em] text-clay-600 transition hover:text-clay-700"
                >
                  Library
                </Link>
              </div>
              {recentReads.length > 0 ? (
                <div className="mt-4 divide-y divide-ink/6">
                  {recentReads.slice(0, 4).map((summary) => (
                    <Link
                      key={summary.book.id}
                      to={`/books/${summary.book.id}/read`}
                      className="group flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="w-8 shrink-0">
                        <BookCoverArt
                          book={summary.book}
                          dayCount={summary.document.totalDays}
                          variant="card"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 font-serif text-[14px] font-medium leading-tight text-ink">
                          {summary.book.title}
                        </p>
                        <p className="mt-1 font-sans text-[10px] text-ink-faint">
                          {formatPercent(summary.percent)} · {formatRelative(summary.lastReadAt)}
                        </p>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-faint transition group-hover:translate-x-0.5 group-hover:text-clay-600" />
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-dashed border-ink/12 px-4 py-6 text-center">
                  <p className="font-serif text-[16px] italic text-ink-muted">
                    Your reading history will appear here.
                  </p>
                  <p className="mt-1.5 text-[11px] text-ink-faint">
                    Open a book and begin turning pages.
                  </p>
                </div>
              )}
            </div>
          </section>

          <section className="mt-14">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.22em] text-clay-500">
                  On your shelf
                </p>
                <h2 className="mt-1.5 font-serif text-[30px] font-medium tracking-[-0.03em] text-ink sm:text-[36px]">
                  Recently updated
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={handleUpload}>
                  <Upload className="h-3.5 w-3.5" /> Upload images
                </Button>
                <Link to="/books">
                  <Button variant="secondary" size="sm">
                    All books <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {recentBooks.slice(0, 12).map((summary, index) => (
                <BookCard key={summary.book.id} summary={summary} priority={index < 3} />
              ))}
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="group flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-[3px_10px_10px_3px] border border-dashed border-ink/15 bg-paper-50/40 px-4 text-center transition hover:border-clay-300 hover:bg-clay-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-400"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/10 bg-paper-50 text-ink-muted transition group-hover:border-clay-300 group-hover:text-clay-600">
                  <Plus className="h-5 w-5" />
                </span>
                <span className="font-serif text-[17px] font-medium text-ink">New book</span>
                <span className="text-[10.5px] text-ink-faint">Start another journey</span>
              </button>
            </div>
          </section>
        </>
      )}

      <BookFormModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <BookPickerDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        books={summaries}
        title="Upload learning images"
        description="Choose the book these pages belong to. You can create a new day inside the upload screen."
        onSelect={(summary) => {
          setPickerOpen(false)
          navigate(`/books/${summary.book.id}/upload`)
        }}
      />
    </div>
  )
}

function Stat({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon: typeof BookOpen
}) {
  return (
    <div className="px-0 lg:px-5">
      <p className="flex items-center gap-1.5 font-sans text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink-faint">
        <Icon className="h-3 w-3" strokeWidth={1.8} aria-hidden />
        {label}
      </p>
      <p className="mt-1.5 font-serif text-[25px] font-medium leading-none text-ink">{value}</p>
    </div>
  )
}

function ContinueReadingCard({ summary }: { summary: BookSummary }) {
  const { book, document, progress, percent } = summary
  const resumePage = getResumePage(document, progress)
  const chapter = resumePage > 0 ? getChapterForPage(document, resumePage) : null
  const started = Boolean(progress && resumePage > 0)

  return (
    <div className="relative overflow-hidden rounded-[24px] border border-ink/8 bg-ink px-5 py-6 text-paper-100 shadow-book sm:px-7 sm:py-7">
      <div
        className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full opacity-40 blur-3xl"
        style={{ backgroundColor: 'rgba(204,117,84,.35)' }}
      />
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
        <Link
          to={`/books/${book.id}/read`}
          className="mx-auto w-[132px] shrink-0 transition-transform duration-500 hover:-translate-y-1 sm:mx-0 sm:w-[148px]"
          aria-label={`Continue reading ${book.title}`}
        >
          <BookCoverArt
            book={book}
            dayCount={document.totalDays}
            variant="detail"
            priority
          />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-paper-300/60">
            <span className="h-1 w-1 rounded-full bg-clay-300" />
            {started ? 'Pick up where you left off' : 'Ready when you are'}
          </p>
          <h2 className="mt-2.5 font-serif text-[27px] font-medium leading-tight tracking-[-0.025em] text-paper-50 sm:text-[32px]">
            {book.title}
          </h2>
          <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-paper-200/60">
            {book.description || 'A visual learning journey, bound one page at a time.'}
          </p>
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-3 font-sans text-[10px] font-semibold text-paper-200/70">
              <span>
                {started ? `Page ${resumePage} of ${document.totalPages}` : 'Not started'}
                {chapter ? ` · Day ${chapter.day.dayNumber}` : ''}
              </span>
              <span>{formatPercent(percent)}</span>
            </div>
            <ProgressBar value={percent} tone="light" label={`${book.title} progress`} />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <Link to={`/books/${book.id}/read`}>
              <Button variant="secondary" size="sm" className="border-white/15 bg-white/10 text-white hover:bg-white/15">
                <BookOpen className="h-3.5 w-3.5" />
                {started ? 'Continue reading' : 'Open book'}
              </Button>
            </Link>
            <Link to={`/books/${book.id}`}>
              <Button variant="ghost" size="sm" className="text-paper-200/70 hover:bg-white/10 hover:text-white">
                <Sparkles className="h-3.5 w-3.5" /> Book details
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

function StepCard({
  number,
  title,
  text,
  icon: Icon,
}: {
  number: string
  title: string
  text: string
  icon: typeof BookPlus
}) {
  return (
    <div className="rounded-[22px] border border-ink/8 bg-paper-50/50 p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="font-serif text-[30px] italic leading-none text-clay-300">{number}</span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-paper-200 text-ink-muted">
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <h3 className="mt-4 font-serif text-[19px] font-medium tracking-[-0.02em] text-ink">{title}</h3>
      <p className="mt-1.5 text-[12px] leading-relaxed text-ink-muted">{text}</p>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1360px] px-5 pt-10 sm:px-7">
      <div className="h-4 w-48 animate-pulse rounded bg-paper-300/60" />
      <div className="mt-5 h-20 w-2/3 animate-pulse rounded bg-paper-300/60" />
      <div className="mt-4 h-4 w-1/2 animate-pulse rounded bg-paper-200" />
      <div className="mt-10 h-24 animate-pulse rounded-[24px] bg-paper-200/70" />
      <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, index) => (
          <BookCardSkeleton key={index} />
        ))}
      </div>
    </div>
  )
}
