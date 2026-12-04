import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import HTMLFlipBook from 'react-pageflip'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  BookX,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Expand,
  ImageOff,
  ListTree,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import {
  ReaderBackCover,
  ReaderContents,
  ReaderCover,
  ReaderImage,
} from '@/components/reader/ReaderPages'
import { useBookDetail, type BookDetailData } from '@/hooks/useBookData'
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock'
import { useElementSize } from '@/hooks/useElementSize'
import { useFullscreen } from '@/hooks/useFullscreen'
import { useImagePalette } from '@/hooks/useImagePalette'
import { usePrefersReducedMotion } from '@/hooks/useReducedMotion'
import { useBackgroundTheme } from '@/hooks/useBackgroundTheme'
import { useToast } from '@/context/ToastContext'
import { addBookmark, removeBookmark } from '@/services/bookmarks'
import { getReaderMode, setReaderMode, type ReaderMode } from '@/services/preferences'
import { saveProgress } from '@/services/progress'
import { getChapterForPage, getResumePage } from '@/models/bookDocument'
import type { BookPage } from '@/models/types'
import { getBackgroundTheme } from '@/lib/backgrounds'
import { formatNumber, pluralize } from '@/lib/format'
import { cn } from '@/lib/cn'

type FlipOrientation = 'portrait' | 'landscape'

interface FlipController {
  turnToPage: (page: number) => void
  flipNext: () => void
  flipPrev: () => void
  update: () => void
  getCurrentPageIndex: () => number
}

interface FlipBookHandle {
  pageFlip: () => FlipController | null
}

interface ZoomState {
  page: BookPage
  url: string
}

interface SavedPosition {
  page: number
  imageId: string | undefined
}

const PAGE_WIDTH_RATIO = 400 / 560
const MAX_PAGE_WIDTH = 540

export function ReaderPage() {
  const { bookId } = useParams<{ bookId: string }>()
  const detail = useBookDetail(bookId)
  const [searchParams] = useSearchParams()
  const requestPage = searchParams.get('page')
  const { toast } = useToast()
  const reducedMotion = usePrefersReducedMotion()
  const fullscreen = useFullscreen()
  const stage = useElementSize<HTMLDivElement>()
  const { selection } = useBackgroundTheme()
  const pageBackgroundTheme = getBackgroundTheme(selection.pages)

  const flipRef = useRef<FlipBookHandle | null>(null)
  const pagesRef = useRef<BookPage[]>([])
  const progressRef = useRef<SavedPosition | null>(null)
  const totalPagesRef = useRef(0)
  const readyRef = useRef(false)

  const [mode, setMode] = useState<ReaderMode>(() =>
    bookId ? getReaderMode(bookId) : 'double',
  )
  const [orientation, setOrientation] = useState<FlipOrientation>(
    mode === 'single' ? 'portrait' : 'landscape',
  )
  const [flipIndex, setFlipIndex] = useState(0)
  const [ready, setReady] = useState(false)
  const [initializedFor, setInitializedFor] = useState<string | null>(null)
  const [pendingTarget, setPendingTarget] = useState<number | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [zoom, setZoom] = useState<ZoomState | null>(null)

  const book = detail?.book ?? null
  const document = detail?.document ?? null
  const totalPages = document?.totalPages ?? 0
  pagesRef.current = document?.pages ?? []
  totalPagesRef.current = totalPages
  readyRef.current = ready

  useBodyScrollLock(sidebarOpen || Boolean(zoom))

  useEffect(() => {
    setMode(bookId ? getReaderMode(bookId) : 'double')
  }, [bookId])

  useEffect(() => {
    if (!detail || detail.book.id !== bookId) return
    if (initializedFor === detail.book.id) return
    const total = detail.document.totalPages
    let target = 0

    if (requestPage !== null) {
      const parsed = Number(requestPage)
      if (Number.isFinite(parsed)) {
        target = Math.min(Math.max(0, Math.floor(parsed)), total)
      }
    } else {
      target = getResumePage(detail.document, detail.progress)
    }

    // Flip index 0 is the cover and index 1 is the generated contents page.
    setFlipIndex(target <= 0 ? 0 : target + 1)
    setOrientation(getReaderMode(detail.book.id) === 'single' ? 'portrait' : 'landscape')
    setInitializedFor(detail.book.id)
  }, [detail, bookId, requestPage, initializedFor])

  const stageWidth = stage.width
  const stageHeight = stage.height
  const bookWidth = useMemo(() => {
    if (!stageWidth || !stageHeight || !totalPages) return 0
    const pagesAcross = mode === 'double' ? 2 : 1
    const pageWidth = Math.min(
      (stageWidth - 16) / pagesAcross,
      (stageHeight - 16) * PAGE_WIDTH_RATIO,
      MAX_PAGE_WIDTH,
    )
    if (pageWidth < 80) return 0
    return Math.round(pageWidth * pagesAcross)
  }, [stageWidth, stageHeight, mode, totalPages])

  const goToPage = useCallback((target: number) => {
    const total = totalPagesRef.current
    const safe = Math.max(0, Math.min(target, total + 1))
    // Image page 0 is the cover, 1..N follow the contents page, and N + 1 is
    // the back cover.
    const flipTarget = safe === 0 ? 0 : safe > total ? total + 2 : safe + 1
    const controller = flipRef.current?.pageFlip()
    if (controller) {
      controller.turnToPage(flipTarget)
      setFlipIndex(controller.getCurrentPageIndex())
    } else {
      setPendingTarget(flipTarget)
      setFlipIndex(flipTarget)
    }
    setSidebarOpen(false)
  }, [])

  const handleFlip = useCallback((event: { data: unknown }) => {
    if (typeof event.data === 'number') {
      setFlipIndex(event.data)
      setReady(true)
    }
  }, [])

  const handleOrientation = useCallback((event: { data: unknown }) => {
    if (event.data === 'portrait' || event.data === 'landscape') {
      setOrientation(event.data)
    }
  }, [])

  const handleInit = useCallback(() => {
    // startPage may point at the right-hand page of a spread. Ask the flipbook
    // which page index is actually shown so labels, progress and bookmarks
    // always refer to the visible spread.
    const actual = flipRef.current?.pageFlip()?.getCurrentPageIndex()
    if (typeof actual === 'number') setFlipIndex(actual)
    setReady(true)
  }, [])

  const changeMode = (next: ReaderMode) => {
    if (next === mode || !book) return
    setReaderMode(book.id, next)
    setMode(next)
    setOrientation(next === 'single' ? 'portrait' : 'landscape')
    setReady(false)
  }

  const isFrontCover = Boolean(document) && flipIndex === 0
  const isContents = Boolean(document) && flipIndex === 1
  // In two-page mode the spread at index 1 pairs the generated contents page
  // with the first image page, so treat the first image page as current there.
  const currentPage = isFrontCover
    ? 0
    : isContents
      ? orientation === 'landscape'
        ? Math.min(1, totalPages)
        : 0
      : Math.min(Math.max(1, flipIndex - 1), totalPages)
  const physicalPages = totalPages + 3
  const lastFlipIndex =
    orientation === 'portrait'
      ? physicalPages - 1
      : physicalPages % 2 === 0
        ? physicalPages - 1
        : physicalPages - 2
  const isBackCover = Boolean(document) && totalPages > 0 && flipIndex >= totalPages + 2
  const atEnd = flipIndex >= lastFlipIndex
  const progressPercent =
    totalPages > 0 ? Math.min(100, (currentPage / totalPages) * 100) : 0
  const currentChapter =
    document && currentPage > 0 ? getChapterForPage(document, currentPage) : null
  const spreadEnd =
    orientation === 'landscape' && !isBackCover && flipIndex > 0
      ? Math.min(totalPages, flipIndex)
      : currentPage
  const activePage = currentPage > 0 ? (document?.pages[currentPage - 1] ?? null) : null
  const ambientPalette = useImagePalette(
    activePage?.image.thumbnailKey ??
      (isFrontCover
        ? book?.cover?.thumbnailKey
        : isContents
          ? document?.pages[0]?.image.thumbnailKey
          : null),
  )
  const activeBookmark =
    detail?.resolvedBookmarks.find((bookmark) => bookmark.resolvedPageNumber === currentPage) ??
    null

  const pages = useMemo(() => {
    if (!book || !document) return []
    const nodes: ReactNode[] = [
      <ReaderCover
        key="front-cover"
        book={book}
        totalDays={document.totalDays}
      />,
    ]
    nodes.push(
      <ReaderContents
        key="contents"
        book={book}
        chapters={document.chapters}
        totalPages={document.totalPages}
        onJump={goToPage}
      />,
    )
    for (const page of document.pages) {
      nodes.push(
        <ReaderImage
          key={page.image.id}
          page={page}
          onZoom={(targetPage, url) => setZoom({ page: targetPage, url })}
        />,
      )
    }
    nodes.push(
      <ReaderBackCover
        key="back-cover"
        book={book}
        totalDays={document.totalDays}
        totalPages={document.totalPages}
      />,
    )
    return nodes
    // The pages must keep a stable identity across progress/bookmark live-query updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    book?.id,
    book?.title,
    book?.description,
    book?.accent,
    book?.cover?.displayKey,
    book?.cover?.thumbnailKey,
    document?.pages.map((page) => `${page.number}:${page.image.updatedAt ?? ''}:${page.image.displayKey}:${page.day.title}`).join('|'),
    document?.totalPages,
    document?.totalDays,
    document?.chapters
      .map((chapter) => `${chapter.day.id}:${chapter.day.title}:${chapter.day.description}:${chapter.pageCount}`)
      .join('|'),
    goToPage,
  ])

  useEffect(() => {
    if (!ready || !initializedFor || pendingTarget === null) return
    const controller = flipRef.current?.pageFlip()
    if (!controller) return
    controller.turnToPage(pendingTarget)
    setFlipIndex(controller.getCurrentPageIndex())
    setPendingTarget(null)
  }, [ready, initializedFor, pendingTarget])

  useEffect(() => {
    if (!bookId || !ready || !initializedFor || !document) return
    // A portrait contents page is front matter; keep the reader's previous
    // position instead of resetting progress to the cover.
    if (isContents && orientation === 'portrait') return
    const page = isFrontCover ? 0 : currentPage
    const imageId = page > 0 ? pagesRef.current[page - 1]?.image.id : undefined
    progressRef.current = { page, imageId }
    const timer = window.setTimeout(() => {
      void saveProgress(bookId, page, imageId, totalPagesRef.current).catch(() => undefined)
    }, 450)
    return () => window.clearTimeout(timer)
  }, [bookId, ready, initializedFor, flipIndex, document, isContents, orientation, isFrontCover, currentPage])

  useEffect(() => {
    return () => {
      if (!bookId || !readyRef.current) return
      const snapshot = progressRef.current
      if (!snapshot) return
      void saveProgress(
        bookId,
        snapshot.page,
        snapshot.imageId,
        totalPagesRef.current,
      ).catch(() => undefined)
    }
  }, [bookId])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable
      ) {
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return

      if (event.key === 'ArrowRight' || event.key === 'PageDown' || event.key === ' ') {
        event.preventDefault()
        flipRef.current?.pageFlip()?.flipNext()
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault()
        flipRef.current?.pageFlip()?.flipPrev()
      } else if (event.key.toLowerCase() === 't') {
        setSidebarOpen((open) => !open)
      } else if (event.key.toLowerCase() === 'b') {
        if (activePage && !sidebarOpen && !zoom) void toggleBookmark(activePage)
      } else if (event.key.toLowerCase() === 'f') {
        void fullscreen.toggle()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const toggleBookmark = async (page: BookPage) => {
    if (!book) return
    const existing = detail?.resolvedBookmarks.find(
      (bookmark) => bookmark.imageId === page.image.id,
    )
    try {
      if (existing) {
        await removeBookmark(existing.id)
        toast('Bookmark removed.', 'info')
      } else {
        await addBookmark(book.id, page)
        toast(`Bookmarked page ${page.number}.`, 'success')
      }
    } catch {
      toast('Could not update this bookmark.', 'error')
    }
  }

  const handleRemoveBookmark = async (id: string) => {
    try {
      await removeBookmark(id)
      toast('Bookmark removed.', 'info')
    } catch {
      toast('Could not remove this bookmark.', 'error')
    }
  }

  if (detail === undefined) return <ReaderLoading />

  if (!bookId || detail === null) {
    return (
      <ReaderMessage
        icon={BookX}
        title="This book could not be opened"
        message="It may have been deleted from this device, or the link may be out of date."
      />
    )
  }

  if (detail.document.totalPages === 0) {
    return (
      <ReaderMessage
        icon={ImageOff}
        title="No pages to read yet"
        message="Add a learning day and upload images. Each image becomes a page in this book."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Link to={`/books/${bookId}/upload`}>
              <button
                type="button"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-clay-500 px-5 font-sans text-[13px] font-semibold text-white transition hover:bg-clay-600"
              >
                <BookOpen className="h-4 w-4" /> Upload images
              </button>
            </Link>
            <Link to={`/books/${bookId}`}>
              <button
                type="button"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-5 font-sans text-[13px] font-semibold text-paper-100 transition hover:bg-white/15"
              >
                <ArrowLeft className="h-4 w-4" /> Book details
              </button>
            </Link>
          </div>
        }
      />
    )
  }

  if (!initializedFor || !book) return <ReaderLoading />

  const totalPageCount = detail.document.totalPages
  const pageLabel = isFrontCover
    ? 'Front cover'
    : isContents
      ? orientation === 'landscape'
        ? `Contents · Page ${currentPage}`
        : 'Contents'
      : isBackCover
        ? 'The end'
        : `Page ${currentPage}${spreadEnd > currentPage ? `–${spreadEnd}` : ''} of ${totalPageCount}`

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-[#1c1610] text-paper-100">
      <AnimatePresence initial={false}>
        <motion.div
          key={ambientPalette?.accentRgb ?? 'reader-default'}
          aria-hidden
          className="pointer-events-none absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.65, ease: 'easeOut' }}
          style={{
            background: ambientPalette
              ? `radial-gradient(95% 72% at 50% 18%, rgba(${ambientPalette.accentRgb}, 0.3) 0%, transparent 62%), radial-gradient(80% 60% at 50% 108%, rgba(${ambientPalette.accentRgb}, 0.15) 0%, transparent 68%), linear-gradient(160deg, #211a13 0%, #17120d 60%, #120e0a 100%)`
              : 'radial-gradient(110% 80% at 50% -10%, rgba(204,117,84,.16), transparent 58%), radial-gradient(80% 70% at 50% 110%, rgba(120,149,111,.12), transparent 62%), linear-gradient(160deg, #211a13 0%, #17120d 60%, #120e0a 100%)',
          }}
        />
      </AnimatePresence>
      <div className="paper-grain pointer-events-none absolute inset-0 opacity-[0.04]" aria-hidden />

      <header className="safe-top relative z-30 border-b border-white/8 bg-[#1b1510]/80 px-3 pb-2 backdrop-blur-xl sm:px-5">
        <div className="mx-auto flex w-full max-w-[1500px] items-center gap-2">
          <Link
            to={`/books/${book.id}`}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-paper-200/70 transition hover:bg-white/10 hover:text-paper-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-400"
            aria-label="Back to book details"
            title="Back to book details"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <div className="min-w-0 flex-1">
            <p className="truncate font-serif text-[15px] font-medium leading-tight text-paper-50 sm:text-[17px]">
              {book.title}
            </p>
            <p className="mt-0.5 truncate font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-paper-300/45">
              {isFrontCover
                ? 'Front cover'
                : isContents
                  ? 'Contents'
                  : currentChapter
                    ? `Day ${currentChapter.day.dayNumber} · ${currentChapter.day.title}`
                    : pageLabel}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            <ReaderModeSwitch mode={mode} onChange={changeMode} dark className="hidden sm:flex" />
            <ReaderIconButton
              label={activeBookmark ? 'Remove bookmark' : 'Bookmark this page'}
              active={Boolean(activeBookmark)}
              onClick={() => activePage && void toggleBookmark(activePage)}
              disabled={!activePage}
            >
              {activeBookmark ? (
                <BookmarkCheck className="h-4 w-4" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
            </ReaderIconButton>
            <ReaderIconButton
              label="Search this book"
              onClick={() => setSidebarOpen(true)}
            >
              <Search className="h-4 w-4" />
            </ReaderIconButton>
            <ReaderIconButton label="Table of contents" onClick={() => setSidebarOpen(true)}>
              <ListTree className="h-4 w-4" />
            </ReaderIconButton>
            <ReaderIconButton
              label={fullscreen.isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              onClick={() => void fullscreen.toggle()}
              className="hidden sm:inline-flex"
            >
              {fullscreen.isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </ReaderIconButton>
          </div>
        </div>
        <div className="mx-auto mt-2 h-px w-full max-w-[1500px] overflow-hidden rounded-full bg-white/8">
          <div
            className="h-full rounded-full bg-clay-400/80 transition-[width] duration-500 ease-out-expo"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      <main className="relative z-10 min-h-0 flex-1 px-2 pb-20 pt-3 sm:px-5 sm:pb-24 sm:pt-5">
        <div
          ref={stage.ref}
          className="relative flex h-full w-full items-center justify-center"
          style={{ '--reader-page-bg': pageBackgroundTheme.pages } as CSSProperties}
        >
          {bookWidth > 0 ? (
            <div
              className="reader-stage relative"
              style={{ width: `${bookWidth}px`, maxWidth: '100%' }}
            >
              <div
                className="pointer-events-none absolute inset-x-6 bottom-[-8px] h-8 rounded-[50%] bg-black/55 blur-xl"
                aria-hidden
              />
              <HTMLFlipBook
                key={`flip-${mode}`}
                ref={flipRef}
                className="reader-book"
                style={{}}
                startPage={flipIndex}
                size="stretch"
                width={400}
                height={560}
                minWidth={mode === 'single' ? 100000 : 1}
                maxWidth={MAX_PAGE_WIDTH}
                minHeight={120}
                maxHeight={900}
                drawShadow
                flippingTime={reducedMotion ? 1 : 780}
                usePortrait
                startZIndex={0}
                autoSize
                maxShadowOpacity={0.4}
                showCover
                mobileScrollSupport={false}
                clickEventForward
                useMouseEvents
                swipeDistance={24}
                showPageCorners={false}
                disableFlipByClick={false}
                onFlip={handleFlip}
                onChangeOrientation={handleOrientation}
                onInit={handleInit}
              >
                {pages}
              </HTMLFlipBook>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 text-paper-300/60">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="font-sans text-[10px] uppercase tracking-[0.18em]">
                Opening your book
              </span>
            </div>
          )}
        </div>
      </main>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <nav
          className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/10 bg-[#18130e]/85 p-1.5 shadow-[0_12px_40px_-12px_rgba(0,0,0,.8)] backdrop-blur-xl"
          aria-label="Page navigation"
        >
          <ReaderIconButton
            label="Previous page"
            onClick={() => flipRef.current?.pageFlip()?.flipPrev()}
            disabled={flipIndex <= 0}
            className="h-10 w-10"
          >
            <ChevronLeft className="h-4 w-4" />
          </ReaderIconButton>
          <div className="min-w-[92px] px-2 text-center">
            <p className="font-serif text-[13px] font-medium leading-tight text-paper-100">
              {pageLabel}
            </p>
            <p className="mt-0.5 font-sans text-[8px] font-bold uppercase tracking-[0.16em] text-paper-300/40">
              {formatNumber(totalPageCount)} {pluralize(totalPageCount, 'page')}
            </p>
          </div>
          <ReaderIconButton
            label="Next page"
            onClick={() => flipRef.current?.pageFlip()?.flipNext()}
            disabled={atEnd}
            className="h-10 w-10"
          >
            <ChevronRight className="h-4 w-4" />
          </ReaderIconButton>
        </nav>
      </div>

      <ReaderSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        detail={detail}
        currentPage={currentPage}
        mode={mode}
        onChangeMode={changeMode}
        onJump={goToPage}
        onRemoveBookmark={(id) => void handleRemoveBookmark(id)}
        reducedMotion={reducedMotion}
      />

      <AnimatePresence>
        {zoom ? (
          <ImageLightbox
            key="lightbox"
            page={zoom.page}
            url={zoom.url}
            onClose={() => setZoom(null)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  )
}

function ReaderIconButton({
  label,
  children,
  onClick,
  disabled,
  active,
  className,
}: {
  label: string
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  active?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      aria-pressed={active || undefined}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-full text-paper-200/65 transition hover:bg-white/10 hover:text-paper-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-400 disabled:pointer-events-none disabled:opacity-25',
        active && 'bg-clay-500/20 text-clay-200 hover:bg-clay-500/25 hover:text-clay-100',
        className,
      )}
    >
      {children}
    </button>
  )
}

function ReaderModeSwitch({
  mode,
  onChange,
  dark = false,
  className,
}: {
  mode: ReaderMode
  onChange: (mode: ReaderMode) => void
  dark?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-0.5 rounded-full p-0.5',
        dark ? 'border border-white/10 bg-white/5' : 'border border-ink/10 bg-paper-200/50',
        className,
      )}
      role="group"
      aria-label="Page layout"
    >
      {(['single', 'double'] as const).map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          aria-pressed={mode === option}
          className={cn(
            'rounded-full px-2.5 py-1.5 font-sans text-[10px] font-bold uppercase tracking-[0.1em] transition',
            mode === option
              ? dark
                ? 'bg-paper-100 text-ink'
                : 'bg-ink text-paper-50'
              : dark
                ? 'text-paper-300/55 hover:text-paper-100'
                : 'text-ink-muted hover:text-ink',
          )}
        >
          {option === 'single' ? '1 page' : '2 pages'}
        </button>
      ))}
    </div>
  )
}

function ReaderSidebar({
  open,
  onClose,
  detail,
  currentPage,
  mode,
  onChangeMode,
  onJump,
  onRemoveBookmark,
  reducedMotion,
}: {
  open: boolean
  onClose: () => void
  detail: BookDetailData
  currentPage: number
  mode: ReaderMode
  onChangeMode: (mode: ReaderMode) => void
  onJump: (page: number) => void
  onRemoveBookmark: (id: string) => void
  reducedMotion: boolean
}) {
  const { book, document, resolvedBookmarks } = detail
  const [tab, setTab] = useState<'contents' | 'bookmarks'>('contents')
  const [query, setQuery] = useState('')
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const currentChapter = currentPage > 0 ? getChapterForPage(document, currentPage) : null

  useEffect(() => {
    if (!open) return
    setExpandedChapterId(currentChapter?.day.id ?? document.chapters[0]?.day.id ?? null)
    const timer = window.setTimeout(() => searchRef.current?.focus(), 260)
    return () => window.clearTimeout(timer)
    // Only react when the panel is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const normalized = query.trim().toLowerCase()
  const matchedChapters = normalized
    ? document.chapters.filter((chapter) =>
        `${chapter.day.dayNumber} ${chapter.day.title} ${chapter.day.description}`
          .toLowerCase()
          .includes(normalized),
      )
    : []
  const matchedPages = normalized
    ? document.pages
        .filter((page) =>
          `${page.number} ${page.day.title} ${page.image.fileName}`
            .toLowerCase()
            .includes(normalized),
        )
        .slice(0, 60)
    : []

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[80]">
          <motion.button
            type="button"
            aria-label="Close contents"
            className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.2 }}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Contents and search"
            initial={reducedMotion ? { x: 0 } : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reducedMotion ? { x: 0 } : { x: '100%' }}
            transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-0 right-0 flex w-full max-w-[390px] flex-col border-l border-ink/10 bg-paper-100 text-ink shadow-float"
          >
            <div className="border-b border-ink/8 px-5 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-sans text-[9px] font-bold uppercase tracking-[0.22em] text-clay-500">
                    {document.totalPages} {pluralize(document.totalPages, 'page')} ·{' '}
                    {document.totalDays} {pluralize(document.totalDays, 'day')}
                  </p>
                  <h2 className="mt-1 line-clamp-2 font-serif text-[23px] font-medium leading-[1.06] tracking-[-0.025em] text-ink">
                    {book.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close contents"
                  className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-ink/5 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-400"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative mt-4">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint"
                  aria-hidden
                />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search chapters or pages…"
                  aria-label="Search chapters and pages"
                  className="h-10 w-full rounded-full border border-ink/12 bg-paper-50/80 pl-10 pr-9 font-sans text-[12.5px] text-ink outline-none transition placeholder:text-ink-faint focus:border-clay-300 focus:ring-2 focus:ring-clay-200"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-ink-faint transition hover:bg-ink/5 hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="flex rounded-full bg-paper-200/60 p-0.5">
                  {(['contents', 'bookmarks'] as const).map((entry) => (
                    <button
                      key={entry}
                      type="button"
                      onClick={() => setTab(entry)}
                      aria-pressed={tab === entry}
                      className={cn(
                        'rounded-full px-3 py-1.5 font-sans text-[10.5px] font-semibold capitalize transition',
                        tab === entry
                          ? 'bg-paper-50 text-ink shadow-sm'
                          : 'text-ink-muted hover:text-ink',
                      )}
                    >
                      {entry === 'bookmarks'
                        ? `Bookmarks · ${resolvedBookmarks.length}`
                        : 'Contents'}
                    </button>
                  ))}
                </div>
                <ReaderModeSwitch mode={mode} onChange={onChangeMode} />
              </div>
            </div>

            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-3 py-3">
              {normalized ? (
                <div className="space-y-4">
                  <p className="px-2 font-sans text-[10px] font-bold uppercase tracking-[0.16em] text-ink-faint">
                    {matchedChapters.length + matchedPages.length}{' '}
                    {matchedChapters.length + matchedPages.length === 1 ? 'match' : 'matches'}
                  </p>
                  {matchedChapters.length > 0 ? (
                    <div>
                      <p className="px-2 pb-1 font-sans text-[9px] font-bold uppercase tracking-[0.16em] text-clay-500">
                        Chapters
                      </p>
                      {matchedChapters.map((chapter) => (
                        <ChapterRow
                          key={chapter.day.id}
                          chapter={chapter}
                          currentPage={currentPage}
                          onJump={onJump}
                        />
                      ))}
                    </div>
                  ) : null}
                  {matchedPages.length > 0 ? (
                    <div>
                      <p className="px-2 pb-1 font-sans text-[9px] font-bold uppercase tracking-[0.16em] text-clay-500">
                        Pages
                      </p>
                      {matchedPages.map((page) => (
                        <button
                          key={page.image.id}
                          type="button"
                          onClick={() => onJump(page.number)}
                          className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-paper-200/60"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-paper-200 font-serif text-[13px] font-medium tabular-nums text-ink">
                            {page.number}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-sans text-[11.5px] font-semibold text-ink">
                              {page.image.fileName}
                            </span>
                            <span className="mt-0.5 block truncate font-sans text-[9.5px] text-ink-faint">
                              Day {page.day.dayNumber} · {page.day.title}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {matchedChapters.length === 0 && matchedPages.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-ink/12 px-4 py-8 text-center">
                      <Search className="mx-auto h-5 w-5 text-ink-faint" />
                      <p className="mt-2 font-serif text-[16px] italic text-ink-muted">
                        Nothing matched that search.
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : tab === 'contents' ? (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => onJump(0)}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-paper-200/60"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-paper-100">
                      <BookOpen className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1 font-sans text-[12px] font-semibold text-ink">
                      Front cover
                    </span>
                  </button>
                  {document.chapters.map((chapter) => {
                    const expanded = expandedChapterId === chapter.day.id
                    return (
                      <div key={chapter.day.id}>
                        <div className="flex items-center gap-1">
                          <ChapterRow
                            chapter={chapter}
                            currentPage={currentPage}
                            onJump={onJump}
                            className="flex-1"
                          />
                          {chapter.pageCount > 0 ? (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedChapterId(expanded ? null : chapter.day.id)
                              }
                              aria-label={
                                expanded
                                  ? `Hide pages for day ${chapter.day.dayNumber}`
                                  : `Show pages for day ${chapter.day.dayNumber}`
                              }
                              aria-expanded={expanded}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-faint transition hover:bg-paper-200/60 hover:text-ink"
                            >
                              <ChevronDown
                                className={cn(
                                  'h-3.5 w-3.5 transition-transform',
                                  expanded && 'rotate-180',
                                )}
                              />
                            </button>
                          ) : null}
                        </div>
                        {expanded && chapter.pageCount > 0 ? (
                          <div className="mb-1 grid grid-cols-6 gap-1 px-2 pb-2 pt-1">
                            {chapter.images.map((image, index) => {
                              const pageNumber = chapter.startPage + index
                              return (
                                <button
                                  key={image.id}
                                  type="button"
                                  onClick={() => onJump(pageNumber)}
                                  aria-label={`Go to page ${pageNumber}`}
                                  className={cn(
                                    'flex h-8 items-center justify-center rounded-lg font-serif text-[12px] font-medium tabular-nums transition',
                                    pageNumber === currentPage
                                      ? 'bg-ink text-paper-50'
                                      : 'bg-paper-200/60 text-ink-soft hover:bg-paper-300/60',
                                  )}
                                >
                                  {pageNumber}
                                </button>
                              )
                            })}
                          </div>
                        ) : null}
                      </div>
                    )
                  })}
                  <button
                    type="button"
                    onClick={() => onJump(document.totalPages + 1)}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-paper-200/60"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-paper-200 text-ink-muted">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1 font-sans text-[12px] font-semibold text-ink">
                      Back cover
                    </span>
                  </button>
                </div>
              ) : (
                <div className="space-y-1">
                  {resolvedBookmarks.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-ink/12 px-4 py-9 text-center">
                      <Bookmark className="mx-auto h-5 w-5 text-ink-faint" />
                      <p className="mt-2 font-serif text-[16px] italic text-ink-muted">
                        No bookmarks yet.
                      </p>
                      <p className="mt-1 text-[11px] leading-relaxed text-ink-faint">
                        Tap the bookmark button while reading to keep a page close.
                      </p>
                    </div>
                  ) : (
                    resolvedBookmarks.map((bookmark) => (
                      <div
                        key={bookmark.id}
                        className="group flex items-center gap-2 rounded-xl transition hover:bg-paper-200/60"
                      >
                        <button
                          type="button"
                          onClick={() => onJump(bookmark.resolvedPageNumber ?? 1)}
                          className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2.5 text-left"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-clay-100 text-clay-700">
                            <BookmarkCheck className="h-3.5 w-3.5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-sans text-[11.5px] font-semibold text-ink">
                              {bookmark.page?.day.title ?? bookmark.label}
                            </span>
                            <span className="mt-0.5 block font-sans text-[9.5px] text-ink-faint">
                              Page {bookmark.resolvedPageNumber ?? bookmark.pageNumber} · Day{' '}
                              {bookmark.page?.day.dayNumber ?? '—'}
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            onRemoveBookmark(bookmark.id)
                          }}
                          aria-label="Remove bookmark"
                          className="mr-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-faint opacity-60 transition hover:bg-[#fcf2f0] hover:text-[#8b352d] group-hover:opacity-100"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-ink/8 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <p className="flex items-center gap-1.5 font-sans text-[9.5px] font-medium uppercase tracking-[0.12em] text-ink-faint">
                <CalendarDays className="h-3 w-3" /> Tap any page to jump there
              </p>
            </div>
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  )
}

function ChapterRow({
  chapter,
  currentPage,
  onJump,
  className,
}: {
  chapter: BookDetailData['document']['chapters'][number]
  currentPage: number
  onJump: (page: number) => void
  className?: string
}) {
  const active =
    chapter.pageCount > 0 && currentPage >= chapter.startPage && currentPage <= chapter.endPage
  const disabled = chapter.pageCount === 0
  return (
    <button
      type="button"
      onClick={() => !disabled && onJump(chapter.startPage)}
      disabled={disabled}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-paper-200/60 disabled:cursor-default disabled:hover:bg-transparent',
        className,
      )}
    >
      <span
        className={cn(
          'flex h-8 w-8 shrink-0 flex-col items-center justify-center rounded-lg font-serif text-[13px] font-medium leading-none',
          active ? 'bg-ink text-paper-50' : 'bg-paper-200/70 text-ink',
        )}
      >
        {chapter.day.dayNumber}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            'block truncate font-sans text-[11.5px] font-semibold',
            active ? 'text-ink' : 'text-ink-soft',
          )}
        >
          {chapter.day.title}
        </span>
        <span className="mt-0.5 block font-sans text-[9.5px] tabular-nums text-ink-faint">
          {chapter.pageCount > 0
            ? chapter.pageCount === 1
              ? `Page ${chapter.startPage}`
              : `Pages ${chapter.startPage}–${chapter.endPage}`
            : 'No pages yet'}
        </span>
      </span>
      {active ? <span className="h-1.5 w-1.5 rounded-full bg-clay-500" aria-hidden /> : null}
    </button>
  )
}

function ImageLightbox({
  page,
  url,
  onClose,
}: {
  page: BookPage
  url: string
  onClose: () => void
}) {
  const [scale, setScale] = useState(1)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
      else if (event.key === '+' || event.key === '=') {
        event.preventDefault()
        setScale((value) => Math.min(4, value + 0.5))
      } else if (event.key === '-') {
        event.preventDefault()
        setScale((value) => Math.max(1, value - 0.5))
      } else if (event.key === '0') {
        setScale(1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Zoomed page ${page.number}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.18 }}
      className="fixed inset-0 z-[90] flex flex-col bg-[#0c0906]/96 backdrop-blur-sm"
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-3 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-5">
        <div className="min-w-0">
          <p className="truncate font-sans text-[11px] font-semibold text-paper-100">
            Page {page.number} · Day {page.day.dayNumber}
          </p>
          <p className="mt-0.5 truncate font-sans text-[9px] text-paper-300/50">
            {page.image.fileName}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <ReaderIconButton
            label="Zoom out"
            onClick={() => setScale((value) => Math.max(1, value - 0.5))}
            disabled={scale <= 1}
          >
            <Minus className="h-4 w-4" />
          </ReaderIconButton>
          <span className="min-w-[46px] text-center font-sans text-[11px] font-semibold tabular-nums text-paper-200/75">
            {Math.round(scale * 100)}%
          </span>
          <ReaderIconButton
            label="Zoom in"
            onClick={() => setScale((value) => Math.min(4, value + 0.5))}
            disabled={scale >= 4}
          >
            <Plus className="h-4 w-4" />
          </ReaderIconButton>
          <ReaderIconButton label="Reset zoom" onClick={() => setScale(1)} disabled={scale === 1}>
            <RotateCcw className="h-4 w-4" />
          </ReaderIconButton>
          <ReaderIconButton label="Close image" onClick={onClose} className="ml-1 bg-white/10">
            <X className="h-4 w-4" />
          </ReaderIconButton>
        </div>
      </div>

      <div className="no-scrollbar min-h-0 flex-1 overflow-auto">
        <div className="flex min-h-full w-full items-start justify-center p-3 sm:p-5">
          <img
            src={url}
            alt={`${page.day.title} — page ${page.number} enlarged`}
            className={cn(
              'rounded-sm shadow-[0_20px_80px_-20px_rgba(0,0,0,.9)]',
              scale === 1 ? 'max-h-[calc(100dvh-7.5rem)] max-w-full object-contain' : 'max-w-none',
            )}
            style={scale === 1 ? undefined : { width: `${scale * 100}%`, height: 'auto' }}
            draggable={false}
          />
        </div>
      </div>

      <div className="safe-bottom flex items-center justify-between gap-3 border-t border-white/10 px-4 py-2">
        <p className="font-sans text-[9px] uppercase tracking-[0.14em] text-paper-300/40">
          {page.day.title}
        </p>
        <p className="flex items-center gap-1.5 font-sans text-[9px] font-semibold text-paper-300/50">
          <Expand className="h-3 w-3" /> Keyboard: + − 0 · Esc
        </p>
      </div>
    </motion.div>
  )
}

function ReaderLoading() {
  return (
    <div className="flex h-[100dvh] items-center justify-center bg-[#1c1610] text-paper-200/70">
      <div className="flex flex-col items-center gap-4">
        <span className="relative flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/5">
          <Loader2 className="h-5 w-5 animate-spin text-clay-300" />
        </span>
        <p className="font-sans text-[10px] font-bold uppercase tracking-[0.22em]">
          Opening your book
        </p>
      </div>
    </div>
  )
}

function ReaderMessage({
  icon: Icon,
  title,
  message,
  action,
}: {
  icon: typeof BookX
  title: string
  message: string
  action?: ReactNode
}) {
  return (
    <div className="relative flex h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[#1c1610] px-5 text-center text-paper-100">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(90% 70% at 50% 0%, rgba(204,117,84,.14), transparent 60%), linear-gradient(150deg, #211a13, #120e0a)',
        }}
        aria-hidden
      />
      <div className="paper-grain pointer-events-none absolute inset-0 opacity-[0.04]" aria-hidden />
      <div className="relative w-full max-w-md rounded-[26px] border border-white/10 bg-white/[0.04] px-6 py-9 shadow-[0_30px_100px_-30px_rgba(0,0,0,.8)] backdrop-blur">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-clay-500/15 text-clay-300">
          <Icon className="h-6 w-6" strokeWidth={1.4} />
        </span>
        <h1 className="mt-5 font-serif text-[30px] font-medium leading-tight tracking-[-0.03em] text-paper-50">
          {title}
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-paper-300/60">
          {message}
        </p>
        {action ? <div className="mt-6">{action}</div> : null}
        <Link
          to="/books"
          className="mt-5 inline-flex items-center gap-1.5 font-sans text-[10px] font-bold uppercase tracking-[0.14em] text-paper-300/50 transition hover:text-paper-100"
        >
          <ArrowLeft className="h-3 w-3" /> Back to library
        </Link>
      </div>
    </div>
  )
}
