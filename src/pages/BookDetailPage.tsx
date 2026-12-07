import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArchiveRestore,
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Download,
  Images,
  Layers3,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageLoader } from '@/components/ui/Spinner'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { BookCoverArt } from '@/components/books/BookCoverArt'
import { BookFormModal } from '@/components/books/BookFormModal'
import { DayFormModal } from '@/components/days/DayFormModal'
import { DaySection } from '@/components/days/DaySection'
import { useBookDetail } from '@/hooks/useBookData'
import { useConfirm } from '@/context/ConfirmContext'
import { useToast } from '@/context/ToastContext'
import { formatDate, formatRelative } from '@/lib/date'
import { formatNumber, formatPercent, slugify } from '@/lib/format'
import { getChapterForPage, getResumePage } from '@/models/bookDocument'
import type { LearningDay, LearningImage } from '@/models/types'
import { deleteBook } from '@/services/books'
import { deleteDay, reorderDays } from '@/services/days'
import { deleteImage, reorderImages, replaceImage } from '@/services/images'
import { resetProgress } from '@/services/progress'
import { exportBookArchive } from '@/services/backup'
import { saveBlob } from '@/lib/download'

interface ExportState {
  completed: number
  total: number
  label: string
}

export function BookDetailPage() {
  const { bookId } = useParams<{ bookId: string }>()
  const detail = useBookDetail(bookId)
  const navigate = useNavigate()
  const { toast } = useToast()
  const confirm = useConfirm()

  const [editOpen, setEditOpen] = useState(false)
  const [dayModalOpen, setDayModalOpen] = useState(false)
  const [editingDay, setEditingDay] = useState<LearningDay | null>(null)
  const [expandedIds, setExpandedIds] = useState<string[] | null>(null)
  const [exportState, setExportState] = useState<ExportState | null>(null)

  const resumePage = useMemo(
    () => (detail ? getResumePage(detail.document, detail.progress) : 0),
    [detail],
  )

  if (detail === undefined) return <PageLoader label="Opening your book…" />

  if (detail === null || !bookId) {
    return (
      <div className="mx-auto w-full max-w-3xl px-5 py-16">
        <EmptyState
          icon={BookOpen}
          title="This book is not on your shelf"
          description="It may have been deleted, or the link is out of date. Your other books are safe."
          action={
            <Link to="/books">
              <Button>
                <ArrowLeft className="h-4 w-4" /> Back to the library
              </Button>
            </Link>
          }
        />
      </div>
    )
  }

  const { book, document, progress, resolvedBookmarks } = detail
  const percent = document.totalPages > 0 ? (resumePage / document.totalPages) * 100 : 0
  const currentChapter =
    resumePage > 0 ? getChapterForPage(document, resumePage) : null
  const finished =
    document.totalPages > 0 && progress ? progress.currentPage >= document.totalPages : false

  const isExpanded = (chapterId: string, index: number) =>
    expandedIds === null ? index === 0 : expandedIds.includes(chapterId)

  const toggleChapter = (chapterId: string) => {
    setExpandedIds((current) => {
      const base =
        current === null
          ? document.chapters.map((chapter, chapterIndex) =>
              chapterIndex === 0 ? chapter.day.id : '',
            ).filter(Boolean)
          : current
      return base.includes(chapterId)
        ? base.filter((id) => id !== chapterId)
        : [...base, chapterId]
    })
  }

  const handleMoveDay = async (chapterIndex: number, direction: -1 | 1) => {
    const ordered = document.chapters.map((chapter) => chapter.day.id)
    const target = chapterIndex + direction
    if (target < 0 || target >= ordered.length) return
    ;[ordered[chapterIndex], ordered[target]] = [ordered[target], ordered[chapterIndex]]
    try {
      await reorderDays(book.id, ordered)
      toast('Chapters reordered.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not reorder chapters.', 'error')
    }
  }

  const handleReorderImage = async (dayId: string, imageId: string, direction: -1 | 1) => {
    const chapter = document.chapters.find((entry) => entry.day.id === dayId)
    if (!chapter) return
    const ordered = chapter.images.map((image) => image.id)
    const from = ordered.indexOf(imageId)
    const to = from + direction
    if (from < 0 || to < 0 || to >= ordered.length) return
    ;[ordered[from], ordered[to]] = [ordered[to], ordered[from]]
    try {
      await reorderImages(dayId, ordered)
      toast('Page order updated.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not reorder images.', 'error')
    }
  }

  const handleReplaceImage = async (image: LearningImage, file: File) => {
    const shouldReplace = await confirm({
      title: 'Replace this page image?',
      description:
        'The new image becomes this page immediately. The previous image is removed from this book.',
      confirmLabel: 'Replace image',
    })
    if (!shouldReplace) return
    try {
      await replaceImage(image.id, file)
      toast('Page image replaced.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not replace this image.', 'error')
    }
  }

  const handleDeleteImage = async (image: LearningImage) => {
    const shouldDelete = await confirm({
      title: 'Remove this page?',
      description: `"${image.fileName}" will be removed from this chapter, along with any bookmark on it. This cannot be undone.`,
      confirmLabel: 'Remove page',
      tone: 'danger',
    })
    if (!shouldDelete) return
    try {
      await deleteImage(image.id)
      toast('Page removed.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not remove this page.', 'error')
    }
  }

  const handleDeleteDay = async (day: LearningDay) => {
    const chapter = document.chapters.find((entry) => entry.day.id === day.id)
    const count = chapter?.images.length ?? 0
    const shouldDelete = await confirm({
      title: `Delete Day ${day.dayNumber}?`,
      description:
        count > 0
          ? `This chapter and its ${count} ${count === 1 ? 'page' : 'pages'} will be removed. The rest of the book is untouched.`
          : 'This empty chapter will be removed. The rest of the book is untouched.',
      confirmLabel: 'Delete chapter',
      tone: 'danger',
    })
    if (!shouldDelete) return
    try {
      await deleteDay(day.id)
      toast('Chapter deleted.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not delete this chapter.', 'error')
    }
  }

  const handleDeleteBook = async () => {
    const shouldDelete = await confirm({
      title: `Delete "${book.title}"?`,
      description:
        'Every learning day, page, bookmark and progress record in this book will be removed from this device. Export a backup first if you may want it later.',
      confirmLabel: 'Delete book',
      tone: 'danger',
    })
    if (!shouldDelete) return
    try {
      await deleteBook(book.id)
      toast('Book deleted.', 'success')
      navigate('/books', { replace: true })
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not delete this book.', 'error')
    }
  }

  const handleResetProgress = async () => {
    const shouldReset = await confirm({
      title: 'Reset reading progress?',
      description: 'The book will be marked as not started. Your pages and bookmarks stay exactly as they are.',
      confirmLabel: 'Reset progress',
    })
    if (!shouldReset) return
    try {
      await resetProgress(book.id)
      toast('Reading progress reset.', 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not reset progress.', 'error')
    }
  }

  const handleExport = async () => {
    setExportState({ completed: 0, total: 0, label: 'Preparing archive…' })
    try {
      const blob = await exportBookArchive(book.id, (next) =>
        setExportState({
          completed: next.completed,
          total: next.total,
          label: next.label,
        }),
      )
      setExportState({ completed: 1, total: 1, label: 'Saving backup…' })
      const fileName = `visual-learning-book-${slugify(book.title)}-${new Date()
        .toISOString()
        .slice(0, 10)}.zip`
      const result = await saveBlob(blob, fileName)
      toast(`Backup saved to ${result.location}.`, 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not export this book.', 'error')
    } finally {
      setExportState(null)
    }
  }

  const openAddDay = () => {
    setEditingDay(null)
    setDayModalOpen(true)
  }

  const openEditDay = (day: LearningDay) => {
    setEditingDay(day)
    setDayModalOpen(true)
  }

  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 pt-6 sm:px-7 sm:pt-9">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/books"
          className="inline-flex items-center gap-1.5 font-sans text-[11px] font-semibold text-ink-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Library
        </Link>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={handleExport} disabled={Boolean(exportState)}>
            <Download className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Export ZIP</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleResetProgress}
            disabled={!progress}
            className="text-ink-muted"
          >
            <RotateCcw className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Reset progress</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDeleteBook}
            className="text-[#8b352d] hover:bg-[#8b352d]/8 hover:text-[#7a2b24]"
          >
            <Trash2 className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Delete</span>
          </Button>
        </div>
      </div>

      <section className="mt-6 grid gap-7 sm:gap-9 lg:grid-cols-[210px_1fr] lg:gap-12">
        <div className="mx-auto w-[164px] shrink-0 sm:w-[190px] lg:mx-0 lg:w-full">
          <BookCoverArt
            book={book}
            dayCount={document.totalDays}
            variant="detail"
            priority
          />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="paper">
              <BookOpen className="h-2.5 w-2.5" /> Visual learning book
            </Badge>
            {finished ? (
              <Badge tone="forest">
                <CheckCircle2 className="h-2.5 w-2.5" /> Finished
              </Badge>
            ) : progress ? (
              <Badge tone="clay">In progress</Badge>
            ) : (
              <Badge>New</Badge>
            )}
          </div>
          <h1 className="mt-3 font-serif text-[clamp(34px,5vw,58px)] font-medium leading-[0.98] tracking-[-0.04em] text-ink">
            {book.title}
          </h1>
          <p className="mt-3 max-w-2xl text-[13.5px] leading-relaxed text-ink-soft/90 sm:text-[14.5px]">
            {book.description || 'A visual learning journey, bound one page at a time.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Button
              size="lg"
              onClick={() => navigate(`/books/${book.id}/read`)}
              disabled={document.totalPages === 0}
            >
              <BookOpen className="h-4 w-4" />
              {progress && resumePage > 0 ? 'Continue reading' : 'Read this book'}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => navigate(`/books/${book.id}/upload`)}
            >
              <Upload className="h-4 w-4" /> Upload images
            </Button>
            <Button size="lg" variant="ghost" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" /> Edit details
            </Button>
          </div>

          <dl className="mt-7 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-ink/8 pt-5 sm:grid-cols-4">
            <Meta label="Learning days" value={formatNumber(document.totalDays)} icon={CalendarDays} />
            <Meta label="Images" value={formatNumber(detail.images.length)} icon={Images} />
            <Meta label="Book pages" value={formatNumber(document.totalPages)} icon={Layers3} />
            <Meta
              label="Bookmarks"
              value={formatNumber(resolvedBookmarks.length)}
              icon={ArchiveRestore}
            />
          </dl>

          <div className="mt-5 rounded-2xl border border-ink/8 bg-paper-50/55 px-4 py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-sans text-[10px] font-bold uppercase tracking-[0.14em] text-ink-faint">
                {progress && resumePage > 0
                  ? `Page ${resumePage} of ${document.totalPages}${
                      currentChapter ? ` · Day ${currentChapter.day.dayNumber}` : ''
                    }`
                  : 'Not started yet'}
              </p>
              <p className="font-sans text-[11px] font-semibold tabular-nums text-ink-muted">
                {formatPercent(percent)}
              </p>
            </div>
            <ProgressBar value={percent} className="mt-2.5" label={`${book.title} reading progress`} />
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-[10px] text-ink-faint">
              <span>Created {formatDate(book.createdAt)}</span>
              <span className="h-2.5 w-px bg-ink/10" />
              <span>Updated {formatRelative(book.updatedAt)}</span>
              {progress ? (
                <>
                  <span className="h-2.5 w-px bg-ink/10" />
                  <span>Read {formatRelative(progress.lastReadAt)}</span>
                </>
              ) : null}
            </div>
          </div>

          {resolvedBookmarks.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {resolvedBookmarks.slice(0, 6).map((bookmark) => (
                <Link
                  key={bookmark.id}
                  to={`/books/${book.id}/read?page=${bookmark.resolvedPageNumber ?? 1}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/8 bg-paper-50/70 px-2.5 py-1.5 font-sans text-[10px] font-semibold text-ink-muted transition hover:border-clay-300 hover:text-clay-700"
                >
                  <span className="h-1 w-1 rounded-full bg-clay-400" />
                  {bookmark.page ? `Day ${bookmark.page.day.dayNumber}` : bookmark.label}
                  {bookmark.resolvedPageNumber ? ` · p. ${bookmark.resolvedPageNumber}` : ''}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="mt-12 sm:mt-16">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink/8 pb-4">
          <div>
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.24em] text-clay-500">
              Table of contents
            </p>
            <h2 className="mt-1.5 font-serif text-[29px] font-medium tracking-[-0.03em] text-ink sm:text-[34px]">
              Learning days
            </h2>
            <p className="mt-1 text-[12px] text-ink-muted">
              Reorder chapters and pages. Page numbers rebuild themselves automatically.
            </p>
          </div>
          <Button onClick={openAddDay}>
            <Plus className="h-4 w-4" /> Add learning day
          </Button>
        </div>

        {document.chapters.length === 0 ? (
          <EmptyState
            className="mt-6"
            icon={CalendarDays}
            title="The first chapter is blank"
            description="Add a learning day, then drop in the images from that day. Each image becomes one page of the book."
            action={
              <Button onClick={openAddDay}>
                <Plus className="h-4 w-4" /> Add your first day
              </Button>
            }
          />
        ) : (
          <div className="mt-5 space-y-3">
            {document.chapters.map((chapter, index) => (
              <DaySection
                key={chapter.day.id}
                chapter={chapter}
                bookId={book.id}
                index={index}
                total={document.chapters.length}
                progress={progress}
                expanded={isExpanded(chapter.day.id, index)}
                onToggle={() => toggleChapter(chapter.day.id)}
                onEdit={() => openEditDay(chapter.day)}
                onDelete={() => handleDeleteDay(chapter.day)}
                onMoveDay={(direction) => handleMoveDay(index, direction)}
                onAddImages={() => navigate(`/books/${book.id}/upload?day=${chapter.day.id}`)}
                onReorderImage={(imageId, direction) =>
                  handleReorderImage(chapter.day.id, imageId, direction)
                }
                onReplaceImage={handleReplaceImage}
                onDeleteImage={handleDeleteImage}
              />
            ))}
          </div>
        )}
      </section>

      <section className="mt-12 rounded-[24px] border border-ink/8 bg-paper-50/50 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper-200 text-ink-muted">
              <Smartphone className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-serif text-[18px] font-medium text-ink">
                This book lives only on this device
              </h3>
              <p className="mt-0.5 max-w-xl text-[11.5px] leading-relaxed text-ink-muted">
                Export a ZIP backup before clearing browser data or moving to another phone. Imports
                always create new copies, so your existing shelf is never changed.
              </p>
            </div>
          </div>
          <Link to="/backup">
            <Button variant="secondary" size="sm">
              <ArchiveRestore className="h-3.5 w-3.5" /> Open backup
            </Button>
          </Link>
        </div>
      </section>

      <BookFormModal open={editOpen} onClose={() => setEditOpen(false)} book={book} />
      <DayFormModal
        open={dayModalOpen}
        onClose={() => setDayModalOpen(false)}
        bookId={book.id}
        days={document.days}
        day={editingDay}
      />

      <Dialog
        open={Boolean(exportState)}
        onClose={() => undefined}
        title="Binding your backup"
        description="Originals, metadata, bookmarks and reading progress are being written into the ZIP."
        size="sm"
        hideClose
        footer={
          <span className="flex items-center gap-2 font-sans text-[11px] text-ink-faint">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Keep this screen open
          </span>
        }
      >
        <div className="pb-2">
          <ProgressBar
            value={exportState && exportState.total > 0 ? (exportState.completed / exportState.total) * 100 : 8}
            label="Export progress"
          />
          <p className="mt-3 flex items-center justify-between gap-3 font-sans text-[11px] text-ink-muted">
            <span className="min-w-0 truncate">{exportState?.label ?? 'Preparing…'}</span>
            <span className="shrink-0 tabular-nums">
              {exportState?.total ? `${exportState.completed}/${exportState.total}` : ''}
            </span>
          </p>
        </div>
      </Dialog>
    </div>
  )
}

function Meta({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon: typeof CalendarDays
}) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 font-sans text-[9px] font-bold uppercase tracking-[0.14em] text-ink-faint">
        <Icon className="h-3 w-3" aria-hidden /> {label}
      </dt>
      <dd className="mt-1 font-serif text-[22px] font-medium leading-none text-ink">{value}</dd>
    </div>
  )
}
