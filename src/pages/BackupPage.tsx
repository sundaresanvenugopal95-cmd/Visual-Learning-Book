import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArchiveRestore,
  ArrowRight,
  CheckCircle2,
  Download,
  FileArchive,
  HardDriveDownload,
  Loader2,
  LockKeyhole,
  PackageCheck,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState } from '@/components/ui/EmptyState'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { PageLoader } from '@/components/ui/Spinner'
import { BookCoverArt } from '@/components/books/BookCoverArt'
import { useDashboardData } from '@/hooks/useBookData'
import { useToast } from '@/context/ToastContext'
import { formatBytes, formatNumber, slugify } from '@/lib/format'
import { formatDate } from '@/lib/date'
import { cn } from '@/lib/cn'
import { saveBlob } from '@/lib/download'
import type { ImportSummary } from '@/models/types'
import {
  exportAllArchive,
  exportBookArchive,
  importArchive,
  type ExportProgress,
  type ImportProgress,
} from '@/services/backup'

interface ExportState {
  bookId: string | null
  completed: number
  total: number
  label: string
}

export function BackupPage() {
  const data = useDashboardData()
  const { toast } = useToast()
  const [dragging, setDragging] = useState(false)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [importProgress, setImportProgress] = useState<ImportProgress | null>(null)
  const [summary, setSummary] = useState<ImportSummary | null>(null)
  const [exportState, setExportState] = useState<ExportState | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)

  const handleFile = (file: File | undefined) => {
    if (!file) return
    if (!file.name.toLowerCase().endsWith('.zip')) {
      toast('Choose a Visual Learning Book ZIP backup.', 'error')
      return
    }
    setPendingFile(file)
  }

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    handleFile(file)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    handleFile(event.dataTransfer.files?.[0])
  }

  const runImport = async () => {
    if (!pendingFile) return
    const file = pendingFile
    setPendingFile(null)
    setImporting(true)
    setSummary(null)
    setImportProgress({ completed: 0, total: 1, label: 'Reading archive…' })

    try {
      const result = await importArchive(file, setImportProgress)
      setSummary(result)
      toast(
        `${result.books} ${result.books === 1 ? 'book' : 'books'} imported. Your shelf is up to date.`,
        'success',
      )
    } catch (error) {
      toast(error instanceof Error ? error.message : 'This backup could not be imported.', 'error')
    } finally {
      setImporting(false)
      setImportProgress(null)
    }
  }

  const handleExportAll = async () => {
    if (!data || data.summaries.length === 0) return
    setExportState({ bookId: null, completed: 0, total: 0, label: 'Collecting your books…' })
    try {
      const blob = await exportAllArchive((progress: ExportProgress) =>
        setExportState({ bookId: null, ...progress }),
      )
      setExportState({ bookId: null, completed: 1, total: 1, label: 'Saving archive…' })
      const result = await saveBlob(
        blob,
        `visual-learning-book-all-${new Date().toISOString().slice(0, 10)}.zip`,
      )
      toast(`Full backup saved to ${result.location}.`, 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not build your backup.', 'error')
    } finally {
      setExportState(null)
    }
  }

  const handleExportBook = async (bookId: string, title: string) => {
    setExportState({ bookId, completed: 0, total: 0, label: 'Opening the book…' })
    try {
      const blob = await exportBookArchive(bookId, (progress) =>
        setExportState({ bookId, ...progress }),
      )
      setExportState({ bookId, completed: 1, total: 1, label: 'Saving archive…' })
      const result = await saveBlob(
        blob,
        `visual-learning-book-${slugify(title)}-${new Date().toISOString().slice(0, 10)}.zip`,
      )
      toast(`Backup saved to ${result.location}.`, 'success')
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not export this book.', 'error')
    } finally {
      setExportState(null)
    }
  }

  if (!data) return <PageLoader label="Opening your backup shelf…" />

  return (
    <div className="mx-auto w-full max-w-[1160px] px-5 pt-9 sm:px-7 sm:pt-12">
      <header className="max-w-2xl">
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.26em] text-clay-500">
          Backup &amp; restore
        </p>
        <h1 className="mt-2 font-serif text-[clamp(38px,5vw,58px)] font-medium leading-none tracking-[-0.04em] text-ink">
          Your library, portable
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-ink-muted sm:text-[14.5px]">
          Backups are ordinary ZIP files with a readable manifest and every original image. Nothing
          leaves this device unless you save or share the file yourself.
        </p>
      </header>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <section className="relative overflow-hidden rounded-[24px] border border-ink/8 bg-paper-50/65 p-5 shadow-paper sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-clay-100 text-clay-600">
              <HardDriveDownload className="h-5 w-5" strokeWidth={1.6} />
            </span>
            <span className="rounded-full bg-forest-100 px-2.5 py-1 font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-forest-700">
              Never overwrites
            </span>
          </div>
          <h2 className="mt-4 font-serif text-[25px] font-medium tracking-[-0.02em] text-ink">
            Import a backup
          </h2>
          <p className="mt-1.5 text-[12px] leading-relaxed text-ink-muted">
            Every archive is fully validated first. Books are then added as new copies — existing
            books, pages and progress are never modified or merged.
          </p>

          <div
            onDrop={handleDrop}
            onDragOver={(event) => event.preventDefault()}
            onDragEnter={(event) => {
              event.preventDefault()
              dragDepth.current += 1
              setDragging(true)
            }}
            onDragLeave={(event) => {
              event.preventDefault()
              dragDepth.current = Math.max(0, dragDepth.current - 1)
              if (dragDepth.current === 0) setDragging(false)
            }}
            className={cn(
              'mt-4 rounded-2xl border-2 border-dashed p-5 text-center transition',
              dragging
                ? 'border-clay-400 bg-clay-50/70'
                : 'border-ink/15 bg-paper-100/40 hover:border-clay-300',
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".zip,application/zip,application/x-zip-compressed"
              className="sr-only"
              onChange={handleInput}
            />
            <FileArchive className="mx-auto h-6 w-6 text-ink-faint" strokeWidth={1.4} />
            <p className="mt-2 font-sans text-[11.5px] font-semibold text-ink-soft">
              Drop a .zip backup here
            </p>
            <p className="mt-0.5 text-[10px] text-ink-faint">or choose a file from this device</p>
            <Button
              variant="secondary"
              size="sm"
              className="mt-3"
              onClick={() => fileInputRef.current?.click()}
              disabled={importing}
            >
              <UploadCloud className="h-3.5 w-3.5" /> Choose backup
            </Button>
          </div>

          {summary ? (
            <div className="mt-4 rounded-xl border border-forest-200/70 bg-[#f4f8f1] px-3.5 py-3">
              <p className="flex items-center gap-1.5 font-sans text-[11px] font-bold uppercase tracking-[0.1em] text-forest-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Import complete
              </p>
              <p className="mt-1 text-[11.5px] text-forest-800">
                {summary.books} {summary.books === 1 ? 'book' : 'books'}, {summary.days}{' '}
                {summary.days === 1 ? 'day' : 'days'}, {summary.images}{' '}
                {summary.images === 1 ? 'page' : 'pages'} and {summary.bookmarks}{' '}
                {summary.bookmarks === 1 ? 'bookmark' : 'bookmarks'} restored.
              </p>
              <Link
                to="/books"
                className="mt-2 inline-flex items-center gap-1 font-sans text-[10.5px] font-bold text-forest-700 hover:underline"
              >
                Open the library <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          ) : null}
        </section>

        <section className="relative overflow-hidden rounded-[24px] border border-ink/8 bg-ink px-5 py-6 text-paper-100 shadow-book sm:p-6">
          <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-clay-400/25 blur-3xl" />
          <div className="relative">
            <div className="flex items-start justify-between gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-paper-100">
                <Download className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <LockKeyhole className="h-4 w-4 text-paper-200/45" />
            </div>
            <h2 className="mt-4 font-serif text-[25px] font-medium tracking-[-0.02em] text-paper-50">
              Export everything
            </h2>
            <p className="mt-1.5 text-[12px] leading-relaxed text-paper-200/60">
              One ZIP with {data.stats.totalBooks} {data.stats.totalBooks === 1 ? 'book' : 'books'},{' '}
              {formatNumber(data.stats.totalImages)} original images, metadata, bookmarks and
              reading progress.
            </p>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 font-sans text-[10px] text-paper-200/55">
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-3 w-3" /> Validated manifest
              </span>
              <span className="flex items-center gap-1">
                <PackageCheck className="h-3 w-3" /> Original quality
              </span>
              <span className="flex items-center gap-1">
                <ArchiveRestore className="h-3 w-3" /> Restores offline
              </span>
            </div>
            <Button
              variant="secondary"
              className="mt-5 border-white/15 bg-white/10 text-white hover:bg-white/15"
              onClick={handleExportAll}
              disabled={Boolean(exportState) || data.summaries.length === 0}
            >
              <Download className="h-4 w-4" /> Export full backup
            </Button>
          </div>
        </section>
      </div>

      <section className="mt-12">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink/8 pb-4">
          <div>
            <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.22em] text-clay-500">
              By book
            </p>
            <h2 className="mt-1.5 font-serif text-[28px] font-medium tracking-[-0.03em] text-ink">
              Export one journey
            </h2>
          </div>
          <p className="font-sans text-[10px] text-ink-faint">
            {data.summaries.length} {data.summaries.length === 1 ? 'book' : 'books'} on the shelf
          </p>
        </div>

        {data.summaries.length === 0 ? (
          <EmptyState
            className="mt-6"
            icon={FileArchive}
            title="Nothing to back up yet"
            description="Create a book and add learning images first. Then you can export it as a portable ZIP."
            action={
              <Link to="/books">
                <Button>
                  Open the library <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="mt-4 space-y-2">
            {data.summaries
              .slice()
              .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
              .map((summary) => {
                const busy = exportState?.bookId === summary.book.id
                return (
                  <div
                    key={summary.book.id}
                    className="flex items-center gap-3 rounded-2xl border border-ink/8 bg-paper-50/50 px-3 py-3 transition hover:border-ink/12 sm:px-4"
                  >
                    <Link
                      to={`/books/${summary.book.id}`}
                      className="w-9 shrink-0"
                      aria-label={`Open ${summary.book.title}`}
                    >
                      <BookCoverArt
                        book={summary.book}
                        dayCount={summary.document.totalDays}
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/books/${summary.book.id}`}
                        className="line-clamp-1 font-serif text-[16px] font-medium leading-tight text-ink hover:text-clay-700"
                      >
                        {summary.book.title}
                      </Link>
                      <p className="mt-1 font-sans text-[10px] text-ink-faint">
                        {summary.document.totalDays}{' '}
                        {summary.document.totalDays === 1 ? 'day' : 'days'} ·{' '}
                        {summary.images.length} {summary.images.length === 1 ? 'page' : 'pages'} ·
                        updated {formatDate(summary.updatedAt)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleExportBook(summary.book.id, summary.book.title)}
                      disabled={Boolean(exportState)}
                      className="shrink-0"
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span className="hidden sm:inline">Export</span>
                    </Button>
                  </div>
                )
              })}
          </div>
        )}
      </section>

      <section className="mt-10 grid gap-3 sm:grid-cols-3">
        <Note
          icon={ShieldCheck}
          title="Validated before import"
          text="File names, sizes, signatures and references are checked. A bad archive is rejected before anything is written."
        />
        <Note
          icon={PackageCheck}
          title="Originals preserved"
          text="Backups store your original images. Lighter reader copies and thumbnails are rebuilt from them on import."
        />
        <Note
          icon={LockKeyhole}
          title="No cloud, no account"
          text="There is no server. Keep the ZIP somewhere safe, because clearing app storage removes the library."
        />
      </section>

      <Dialog
        open={Boolean(pendingFile)}
        onClose={() => setPendingFile(null)}
        title="Import this backup?"
        description="Validation runs first. If anything is wrong, your current library stays exactly as it is."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingFile(null)}>
              Cancel
            </Button>
            <Button onClick={runImport}>
              <ArchiveRestore className="h-4 w-4" /> Import backup
            </Button>
          </>
        }
      >
        {pendingFile ? (
          <div className="flex items-center gap-3 rounded-xl border border-ink/10 bg-paper-50/70 px-3.5 py-3">
            <FileArchive className="h-6 w-6 shrink-0 text-clay-600" />
            <div className="min-w-0">
              <p className="truncate font-sans text-[12px] font-semibold text-ink">
                {pendingFile.name}
              </p>
              <p className="mt-0.5 font-sans text-[10.5px] text-ink-faint">
                {formatBytes(pendingFile.size)} · ZIP archive
              </p>
            </div>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={importing}
        onClose={() => undefined}
        title="Restoring your books"
        description="Each image is verified and rebuilt before the library is updated in one safe step."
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
            value={
              importProgress && importProgress.total > 0
                ? (importProgress.completed / importProgress.total) * 100
                : 6
            }
            label="Import progress"
          />
          <p className="mt-3 flex items-center justify-between gap-3 font-sans text-[11px] text-ink-muted">
            <span className="min-w-0 truncate">{importProgress?.label ?? 'Reading archive…'}</span>
            <span className="shrink-0 tabular-nums">
              {importProgress?.total ? `${importProgress.completed}/${importProgress.total}` : ''}
            </span>
          </p>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(exportState)}
        onClose={() => undefined}
        title="Writing your backup"
        description="Original images, metadata, bookmarks and progress are being packed into the ZIP."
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
            value={
              exportState && exportState.total > 0
                ? (exportState.completed / exportState.total) * 100
                : 8
            }
            label="Export progress"
          />
          <p className="mt-3 flex items-center justify-between gap-3 font-sans text-[11px] text-ink-muted">
            <span className="min-w-0 truncate">{exportState?.label ?? 'Preparing…'}</span>
            <span className="shrink-0 tabular-nums">
              {exportState?.total ? `${exportState.completed}/${exportState.total}` : ''}
            </span>
          </p>
          <button
            type="button"
            onClick={() => setExportState(null)}
            className="mt-3 inline-flex items-center gap-1 font-sans text-[10px] font-semibold text-ink-faint transition hover:text-ink"
          >
            <X className="h-3 w-3" /> Hide progress
          </button>
        </div>
      </Dialog>
    </div>
  )
}

function Note({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof ShieldCheck
  title: string
  text: string
}) {
  return (
    <div className="rounded-2xl border border-ink/8 bg-paper-50/45 px-4 py-4">
      <Icon className="h-4 w-4 text-clay-600" strokeWidth={1.6} />
      <h3 className="mt-2 font-serif text-[16px] font-medium text-ink">{title}</h3>
      <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">{text}</p>
    </div>
  )
}
