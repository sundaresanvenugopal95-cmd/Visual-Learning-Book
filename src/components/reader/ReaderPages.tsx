import { forwardRef, type ReactNode } from 'react'
import { BookOpen, ImageOff, Maximize2, Sparkles } from 'lucide-react'
import { BookCoverArt } from '@/components/books/BookCoverArt'
import { LogoMark } from '@/components/layout/LogoMark'
import { useAssetUrl } from '@/hooks/useAssetUrl'
import { useImagePalette } from '@/hooks/useImagePalette'
import { ACCENT_THEMES } from '@/lib/accent'
import type { ImagePalette } from '@/lib/image'
import { cn } from '@/lib/cn'
import type { Book, BookChapter, BookPage } from '@/models/types'

interface FrameProps {
  children: ReactNode
  className?: string
  density?: 'soft' | 'hard'
  label?: string
  background?: ImagePalette | null
}

const ReaderPageFrame = forwardRef<HTMLDivElement, FrameProps>(function ReaderPageFrame(
  { children, className, density = 'soft', label, background },
  ref,
) {
  return (
    <div
      ref={ref}
      data-density={density}
      role="group"
      aria-label={label}
      className={cn('reader-page isolate select-none', className)}
    >
      {background ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundColor: background.base,
            backgroundImage: `radial-gradient(120% 85% at 18% 0%, ${background.glow} 0%, transparent 62%), radial-gradient(90% 65% at 92% 100%, rgba(${background.accentRgb}, 0.18) 0%, transparent 66%), linear-gradient(155deg, ${background.mid} 0%, ${background.base} 50%, ${background.deep} 100%)`,
          }}
        />
      ) : null}
      {children}
    </div>
  )
})

export const ReaderCover = forwardRef<
  HTMLDivElement,
  {
    book: Book
    totalDays: number
  }
>(function ReaderCover({ book, totalDays }, ref) {
  return (
    <ReaderPageFrame
      ref={ref}
      density="hard"
      label={`Front cover of ${book.title}`}
      className="reader-page--cover !bg-ink"
    >
      <BookCoverArt
        book={book}
        dayCount={totalDays}
        variant="reader"
        priority
        className="!h-full !w-full !rounded-none"
      />
    </ReaderPageFrame>
  )
})

export const ReaderContents = forwardRef<
  HTMLDivElement,
  {
    book: Book
    chapters: BookChapter[]
    totalPages: number
    onJump: (page: number) => void
  }
>(function ReaderContents({ book, chapters, totalPages, onJump }, ref) {
  const topics = chapters.filter((chapter) => chapter.pageCount > 0)

  return (
    <ReaderPageFrame ref={ref} label={`Contents of ${book.title}`} className="reader-page--single">
      <div className="flex h-full flex-col px-[8.5%] pb-[4.5%] pt-[6%]">
        <div className="border-b border-ink/12 pb-3">
          <div className="flex items-center gap-2 text-clay-600">
            <BookOpen className="h-3.5 w-3.5" aria-hidden />
            <span className="font-sans text-[8px] font-bold uppercase tracking-[0.24em]">
              Visual Learning Book
            </span>
          </div>
          <div className="mt-1.5 flex items-end justify-between gap-3">
            <h1 className="font-serif text-[clamp(24px,5vw,36px)] font-medium leading-none tracking-[-0.03em] text-ink">
              Contents
            </h1>
            <p className="pb-0.5 font-sans text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
              {topics.length} {topics.length === 1 ? 'topic' : 'topics'}
            </p>
          </div>
          <p className="mt-1.5 line-clamp-1 font-serif text-[11px] italic text-ink-muted">
            {book.title}
          </p>
        </div>

        <ol className="no-scrollbar mt-2 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5">
          {topics.map((chapter, index) => (
            <li key={chapter.day.id}>
              <button
                type="button"
                onClick={() => onJump(chapter.startPage)}
                className="group flex w-full items-start gap-2.5 rounded-xl px-2 py-2 text-left transition hover:bg-ink/[0.045] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-300"
              >
                <span className="mt-0.5 inline-flex shrink-0 items-center justify-center rounded-full bg-clay-100 px-2 py-0.5 font-sans text-[8px] font-bold uppercase tracking-[0.1em] text-clay-700">
                  Content {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 font-serif text-[clamp(13px,2.8vw,16px)] font-medium leading-[1.22] text-ink">
                    {chapter.day.title}
                  </span>
                  {chapter.day.description ? (
                    <span className="mt-0.5 line-clamp-1 font-sans text-[9px] leading-relaxed text-ink-muted">
                      {chapter.day.description}
                    </span>
                  ) : null}
                  <span className="mt-1 block font-sans text-[8px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                    Day {chapter.day.dayNumber} · {chapter.pageCount}{' '}
                    {chapter.pageCount === 1 ? 'page' : 'pages'}
                  </span>
                </span>
                <span className="mt-0.5 shrink-0 font-serif text-[12px] font-medium tabular-nums text-ink-muted">
                  {chapter.pageCount > 1
                    ? `${chapter.startPage}–${chapter.endPage}`
                    : chapter.startPage}
                </span>
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-2 flex items-center justify-between border-t border-ink/10 pt-2 font-sans text-[8px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
          <span className="line-clamp-1">{book.title}</span>
          <span className="shrink-0">{totalPages} pages</span>
        </div>
      </div>
    </ReaderPageFrame>
  )
})

export const ReaderImage = forwardRef<
  HTMLDivElement,
  {
    page: BookPage
    onZoom: (page: BookPage, url: string) => void
  }
>(function ReaderImage({ page, onZoom }, ref) {
  const { url, loading, error } = useAssetUrl(page.image.displayKey)
  const palette = useImagePalette(page.image.thumbnailKey)

  return (
    <ReaderPageFrame
      ref={ref}
      label={`Page ${page.number}, Day ${page.day.dayNumber}, ${page.day.title}`}
      background={palette}
    >
      <div className="flex h-full flex-col px-[7.5%] pb-[4.5%] pt-[5.5%]">
        <div className="flex items-center justify-between gap-3 border-b border-ink/8 pb-2">
          <span className="shrink-0 font-sans text-[8px] font-bold uppercase tracking-[0.2em] text-clay-600">
            Day {page.day.dayNumber}
          </span>
          <span className="truncate font-sans text-[9px] font-semibold uppercase tracking-[0.13em] text-ink-faint">
            {page.day.title}
          </span>
          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-clay-100 text-clay-700">
            <Sparkles className="h-2.5 w-2.5" aria-hidden />
          </span>
        </div>

        <div className="relative mt-3 min-h-0 flex-1">
          <div className="absolute inset-0 overflow-hidden rounded-[2px] border border-navy-700/50 bg-paper-100/70 shadow-[0_2px_10px_rgba(60,42,20,.12)]">
            {url ? (
              <img
                src={url}
                alt={`${page.day.title} — page ${page.number}`}
                className="h-full w-full object-contain"
                draggable={false}
                decoding="async"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-faint">
                {loading ? (
                  <>
                    <span className="h-8 w-8 animate-spin rounded-full border-2 border-clay-300 border-t-transparent" />
                    <span className="font-sans text-[9px] uppercase tracking-[0.18em]">
                      Loading page
                    </span>
                  </>
                ) : (
                  <>
                    <ImageOff className="h-6 w-6" strokeWidth={1.4} />
                    <span className="px-4 text-center font-sans text-[10px]">
                      {error ?? 'This image could not be loaded.'}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          {url ? (
            <button
              type="button"
              onClick={() => onZoom(page, url)}
              className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border border-white/50 bg-paper-50/85 text-ink shadow-sm backdrop-blur transition hover:bg-paper-50 hover:text-clay-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-400"
              aria-label={`Zoom page ${page.number}`}
              title="Zoom image"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <div className="mt-3 flex items-end justify-between gap-3">
          <p className="min-w-0 truncate font-sans text-[8px] text-ink-faint">{page.image.fileName}</p>
          <p className="page-number shrink-0 font-serif text-[12px] italic tabular-nums text-ink-muted">
            {page.number}
          </p>
        </div>
      </div>
    </ReaderPageFrame>
  )
})

export const ReaderBackCover = forwardRef<
  HTMLDivElement,
  {
    book: Book
    totalDays: number
    totalPages: number
  }
>(function ReaderBackCover({ book, totalDays, totalPages }, ref) {
  const theme = ACCENT_THEMES[book.accent]

  return (
    <ReaderPageFrame ref={ref} density="hard" label="Back cover" className="!bg-ink">
      <div
        className="relative flex h-full flex-col items-center justify-between overflow-hidden px-[12%] py-[10%] text-center"
        style={{
          color: theme.text,
          background: `radial-gradient(circle at 68% 20%, ${theme.highlight}66, transparent 58%), linear-gradient(155deg, ${theme.base}, ${theme.deep})`,
        }}
      >
        <div
          className="pointer-events-none absolute inset-[6%] rounded-[2px] border opacity-30"
          style={{ borderColor: theme.foil }}
        />
        <span
          className="relative font-sans text-[8px] font-bold uppercase tracking-[0.28em] opacity-70"
          style={{ color: theme.foil }}
        >
          The last page
        </span>

        <div className="relative">
          <LogoMark className="mx-auto h-10 w-10 opacity-80" />
          <h2 className="mt-4 font-serif text-[clamp(24px,3.2vw,34px)] font-medium leading-[1.04] tracking-[-0.03em]">
            Every day,
            <br />
            one page closer.
          </h2>
          <div className="mx-auto my-4 flex items-center justify-center gap-2 opacity-60">
            <span className="h-px w-6" style={{ backgroundColor: theme.foil }} />
            <span className="h-1 w-1 rotate-45" style={{ backgroundColor: theme.foil }} />
            <span className="h-px w-6" style={{ backgroundColor: theme.foil }} />
          </div>
          <p className="mx-auto max-w-[230px] font-serif text-[11px] italic leading-relaxed opacity-70">
            {book.title}
          </p>
        </div>

        <div className="relative space-y-1.5 font-sans text-[8px] font-semibold uppercase tracking-[0.16em] opacity-60">
          <p>
            {totalDays} {totalDays === 1 ? 'learning day' : 'learning days'} · {totalPages}{' '}
            {totalPages === 1 ? 'page' : 'pages'}
          </p>
          <p className="pt-2 opacity-70" style={{ color: theme.foil }}>
            Visual Learning Book
          </p>
        </div>
      </div>
    </ReaderPageFrame>
  )
})
