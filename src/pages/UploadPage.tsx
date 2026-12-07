import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ImagePlus,
  Images,
  Loader2,
  Pencil,
  Plus,
  UploadCloud,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { PageLoader } from '@/components/ui/Spinner'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Select } from '@/components/ui/Field'
import { DayFormModal } from '@/components/days/DayFormModal'
import { useBookDetail } from '@/hooks/useBookData'
import { useToast } from '@/context/ToastContext'
import {
  MAX_IMAGE_BYTES,
  SUPPORTED_IMAGE_TYPES,
  WARN_IMAGE_BYTES,
} from '@/lib/constants'
import { formatBytes, pluralize } from '@/lib/format'
import { inspectImageFile } from '@/lib/image'
import { createId } from '@/lib/id'
import { cn } from '@/lib/cn'
import type { LearningDay, UploadCandidate } from '@/models/types'
import { uploadImagesToDay, type ImageUploadFailure } from '@/services/images'

interface UploadProgress {
  completed: number
  total: number
  fileName: string
}

export function UploadPage() {
  const { bookId } = useParams<{ bookId: string }>()
  const detail = useBookDetail(bookId)
  const [searchParams] = useSearchParams()
  const { toast } = useToast()

  const [candidates, setCandidates] = useState<UploadCandidate[]>([])
  const [selectedDayId, setSelectedDayId] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [reading, setReading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState<UploadProgress | null>(null)
  const [failures, setFailures] = useState<ImageUploadFailure[]>([])
  const [dayModalOpen, setDayModalOpen] = useState(false)
  const [dayToEdit, setDayToEdit] = useState<LearningDay | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const previewUrls = useRef(new Set<string>())
  const dragDepth = useRef(0)

  const days = detail?.document.chapters ?? []
  const queryDay = searchParams.get('day')

  useEffect(() => {
    return () => {
      for (const url of previewUrls.current) URL.revokeObjectURL(url)
      previewUrls.current.clear()
    }
  }, [])

  useEffect(() => {
    if (!detail) return
    const available = detail.document.chapters.map((chapter) => chapter.day.id)
    if (available.length === 0) {
      setSelectedDayId('')
      return
    }
    setSelectedDayId((current) => {
      if (queryDay && available.includes(queryDay)) return queryDay
      if (current && available.includes(current)) return current
      return available[0]
    })
  }, [detail, queryDay])

  const validCandidates = useMemo(
    () => candidates.filter((candidate) => !candidate.error),
    [candidates],
  )
  const invalidCount = candidates.length - validCandidates.length
  const totalBytes = validCandidates.reduce((sum, candidate) => sum + candidate.file.size, 0)
  const selectedChapter = days.find((chapter) => chapter.day.id === selectedDayId) ?? null

  const addFiles = async (files: File[]) => {
    if (files.length === 0) return
    setReading(true)
    setFailures([])

    const accepted: UploadCandidate[] = []
    for (const file of files) {
      const previewUrl = URL.createObjectURL(file)
      previewUrls.current.add(previewUrl)
      try {
        const info = await inspectImageFile(file)
        accepted.push({
          id: createId(),
          file,
          previewUrl,
          width: info.width,
          height: info.height,
        })
      } catch (error) {
        accepted.push({
          id: createId(),
          file,
          previewUrl,
          width: null,
          height: null,
          error: error instanceof Error ? error.message : 'This file could not be read.',
        })
      }
    }

    setCandidates((current) => [...current, ...accepted])
    const bad = accepted.filter((candidate) => candidate.error).length
    if (bad > 0) {
      toast(
        `${bad} ${pluralize(bad, 'file was', 'files were')} skipped. Only PNG, JPG and WebP images are supported.`,
        'error',
      )
    }
    setReading(false)
  }

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    void addFiles(files)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepth.current = 0
    setIsDragging(false)
    void addFiles(Array.from(event.dataTransfer.files ?? []))
  }

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepth.current += 1
    setIsDragging(true)
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setIsDragging(false)
  }

  const removeCandidate = (candidate: UploadCandidate) => {
    URL.revokeObjectURL(candidate.previewUrl)
    previewUrls.current.delete(candidate.previewUrl)
    setCandidates((current) => current.filter((entry) => entry.id !== candidate.id))
  }

  const clearCandidates = () => {
    for (const candidate of candidates) {
      URL.revokeObjectURL(candidate.previewUrl)
      previewUrls.current.delete(candidate.previewUrl)
    }
    setCandidates([])
  }

  const handleUpload = async () => {
    if (!bookId || !selectedDayId || validCandidates.length === 0 || uploading) return
    setUploading(true)
    setFailures([])
    setProgress({ completed: 0, total: validCandidates.length, fileName: '' })

    try {
      const result = await uploadImagesToDay(
        bookId,
        selectedDayId,
        validCandidates.map((candidate) => candidate.file),
        setProgress,
      )

      setFailures(result.failures)
      const failedNames = new Set(result.failures.map((failure) => failure.fileName))
      const stillToReview = candidates.filter(
        (candidate) => candidate.error || failedNames.has(candidate.file.name),
      )
      for (const candidate of candidates) {
        const keep = stillToReview.some((entry) => entry.id === candidate.id)
        if (!keep) {
          URL.revokeObjectURL(candidate.previewUrl)
          previewUrls.current.delete(candidate.previewUrl)
        }
      }
      setCandidates(stillToReview)

      if (result.added.length > 0) {
        toast(
          `${result.added.length} ${pluralize(result.added.length, 'page')} added to Day ${
            selectedChapter?.day.dayNumber ?? ''
          }.`,
          'success',
        )
      }
      if (result.failures.length > 0) {
        toast(
          `${result.failures.length} ${pluralize(result.failures.length, 'image')} could not be added. Review the notes below.`,
          'error',
        )
      }
      if (result.added.length === 0 && result.failures.length === 0) {
        toast('No images were added.', 'info')
      }
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The upload could not be completed.', 'error')
    } finally {
      setUploading(false)
      setProgress(null)
    }
  }

  if (detail === undefined) return <PageLoader label="Preparing your upload…" />

  if (detail === null || !bookId) {
    return (
      <div className="mx-auto w-full max-w-3xl px-5 py-16">
        <EmptyState
          icon={BookOpen}
          title="This book is not on your shelf"
          description="The book may have been deleted. Return to your library to choose another journey."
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

  const { book, document } = detail
  const hasDays = document.chapters.length > 0

  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 pt-6 sm:px-7 sm:pt-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/books/${book.id}`}
          className="inline-flex items-center gap-1.5 font-sans text-[11px] font-semibold text-ink-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to book
        </Link>
        <span className="font-sans text-[10px] font-bold uppercase tracking-[0.16em] text-ink-faint">
          {document.totalDays} {pluralize(document.totalDays, 'day')} · {document.totalPages}{' '}
          {pluralize(document.totalPages, 'page')}
        </span>
      </div>

      <header className="mt-5 max-w-2xl">
        <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.26em] text-clay-500">
          Add pages
        </p>
        <h1 className="mt-2 font-serif text-[clamp(34px,5vw,52px)] font-medium leading-none tracking-[-0.04em] text-ink">
          Bring {book.title} to life
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-ink-muted sm:text-[14px]">
          Choose a learning day, then drop in its images. Each image becomes one page, in the order
          you add them. You can reorder pages afterwards.
        </p>
      </header>

      {!hasDays ? (
        <EmptyState
          className="mt-8"
          icon={CalendarDays}
          title="Every page needs a day"
          description="Create the first learning day for this book. It becomes the chapter that holds these images."
          action={
            <Button
              onClick={() => {
                setDayToEdit(null)
                setDayModalOpen(true)
              }}
            >
              <Plus className="h-4 w-4" /> Create a learning day
            </Button>
          }
        />
      ) : (
        <div className="mt-8 grid items-start gap-5 lg:grid-cols-[1fr_318px]">
          <div className="min-w-0 space-y-4">
            <div
              onDrop={handleDrop}
              onDragOver={(event) => event.preventDefault()}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              className={cn(
                'relative rounded-[26px] border-2 border-dashed px-5 py-9 text-center transition sm:px-8 sm:py-12',
                isDragging
                  ? 'border-clay-400 bg-clay-50/70 shadow-paper'
                  : 'border-ink/15 bg-paper-50/45 hover:border-clay-300 hover:bg-paper-50/70',
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={SUPPORTED_IMAGE_TYPES.join(',') + ',.jpg,.jpeg'}
                multiple
                className="sr-only"
                onChange={handleFileInput}
              />
              <div className="pointer-events-none absolute inset-3 rounded-[20px] border border-white/40" />
              <div
                className={cn(
                  'mx-auto flex h-14 w-14 items-center justify-center rounded-2xl transition',
                  isDragging ? 'bg-clay-200 text-clay-700' : 'bg-paper-200 text-ink-muted',
                )}
              >
                {reading ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : (
                  <UploadCloud className="h-6 w-6" strokeWidth={1.5} />
                )}
              </div>
              <h2 className="mt-4 font-serif text-[24px] font-medium tracking-[-0.02em] text-ink">
                {isDragging ? 'Release to add your pages' : 'Drop images here'}
              </h2>
              <p className="mx-auto mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-ink-muted">
                {reading
                  ? 'Reading your images and building previews…'
                  : 'PNG, JPG or WebP. Originals are preserved, and a lighter display copy is generated for the reader.'}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={reading || uploading}
                >
                  <ImagePlus className="h-4 w-4" /> Choose images
                </Button>
                {candidates.length > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearCandidates}
                    disabled={uploading}
                  >
                    Clear all
                  </Button>
                ) : null}
              </div>
              <p className="mt-3 font-sans text-[10px] text-ink-faint">
                Up to {Math.round(MAX_IMAGE_BYTES / 1024 / 1024)} MB per image
                {totalBytes > 0 ? ` · ${formatBytes(totalBytes)} ready` : ''}
              </p>
            </div>

            {candidates.length > 0 ? (
              <section className="rounded-[22px] border border-ink/8 bg-paper-50/55 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif text-[20px] font-medium text-ink">
                      {candidates.length} {pluralize(candidates.length, 'image')} queued
                    </h3>
                    {invalidCount > 0 ? (
                      <span className="rounded-full bg-[#fcf2f0] px-2 py-0.5 font-sans text-[9.5px] font-bold text-[#8b352d]">
                        {invalidCount} skipped
                      </span>
                    ) : null}
                  </div>
                  <span className="font-sans text-[10.5px] text-ink-faint">
                    {validCandidates.length} ready to add
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
                  {candidates.map((candidate, index) => (
                    <div
                      key={candidate.id}
                      className={cn(
                        'group relative overflow-hidden rounded-xl border bg-paper-200/50',
                        candidate.error ? 'border-[#d9a29b]' : 'border-ink/10',
                      )}
                    >
                      <div className="aspect-[4/3] overflow-hidden">
                        <img
                          src={candidate.previewUrl}
                          alt={candidate.file.name}
                          className={cn(
                            'h-full w-full object-cover',
                            candidate.error && 'opacity-40 grayscale',
                          )}
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-ink/70 px-1.5 py-0.5 font-sans text-[9px] font-bold tabular-nums text-white/90 backdrop-blur">
                        {index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCandidate(candidate)}
                        disabled={uploading}
                        aria-label={`Remove ${candidate.file.name}`}
                        className="absolute right-1.5 top-1.5 rounded-full bg-ink/70 p-1 text-white/90 backdrop-blur transition hover:bg-[#8b352d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-40"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      <div className="bg-paper-50/90 px-2 py-1.5">
                        <p className="truncate font-sans text-[10px] font-semibold text-ink">
                          {candidate.file.name}
                        </p>
                        {candidate.error ? (
                          <p className="mt-0.5 line-clamp-2 text-[9px] font-medium leading-snug text-[#8b352d]">
                            {candidate.error}
                          </p>
                        ) : (
                          <p className="mt-0.5 flex items-center justify-between gap-1 text-[9px] text-ink-faint">
                            <span>
                              {candidate.width} × {candidate.height}
                            </span>
                            <span
                              className={cn(
                                candidate.file.size > WARN_IMAGE_BYTES && 'text-clay-600',
                              )}
                            >
                              {formatBytes(candidate.file.size)}
                            </span>
                          </p>
                        )}
                      </div>
                      {candidate.file.size > WARN_IMAGE_BYTES && !candidate.error ? (
                        <span className="absolute bottom-[38px] left-1.5 inline-flex items-center gap-1 rounded-full bg-ink/65 px-1.5 py-0.5 text-[8px] font-semibold text-white/80 backdrop-blur">
                          <AlertTriangle className="h-2.5 w-2.5" /> large
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>

                {failures.length > 0 ? (
                  <div role="alert" className="mt-4 rounded-xl bg-[#fcf2f0] px-3.5 py-3">
                    <p className="font-sans text-[11px] font-bold uppercase tracking-[0.1em] text-[#8b352d]">
                      Some images could not be added
                    </p>
                    <ul className="mt-1.5 space-y-1">
                      {failures.map((failure) => (
                        <li key={`${failure.fileName}-${failure.message}`} className="text-[11px] text-[#7a2b24]">
                          <span className="font-semibold">{failure.fileName}</span> — {failure.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>
            ) : null}
          </div>

          <aside className="lg:sticky lg:top-24">
            <div className="rounded-[22px] border border-ink/8 bg-paper-50/70 p-5 shadow-paper">
              <p className="font-sans text-[9.5px] font-bold uppercase tracking-[0.18em] text-ink-faint">
                Destination
              </p>
              <div className="mt-2 flex items-center gap-2">
                <Select
                  value={selectedDayId}
                  onChange={(event) => setSelectedDayId(event.target.value)}
                  aria-label="Choose a learning day"
                  disabled={uploading}
                >
                  {days.map((chapter) => (
                    <option key={chapter.day.id} value={chapter.day.id}>
                      Day {chapter.day.dayNumber} · {chapter.day.title}
                    </option>
                  ))}
                </Select>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  onClick={() => {
                    setDayToEdit(null)
                    setDayModalOpen(true)
                  }}
                  aria-label="Create a new learning day"
                  title="New learning day"
                  disabled={uploading}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {selectedChapter ? (
                <div className="mt-4 rounded-xl bg-paper-200/50 px-3.5 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-serif text-[16px] font-medium leading-tight text-ink">
                        Day {selectedChapter.day.dayNumber}: {selectedChapter.day.title}
                      </p>
                      {selectedChapter.day.description ? (
                        <p className="mt-1 line-clamp-2 font-sans text-[10px] leading-relaxed text-ink-muted">
                          {selectedChapter.day.description}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDayToEdit(selectedChapter.day)
                        setDayModalOpen(true)
                      }}
                      disabled={uploading}
                      aria-label={`Edit day ${selectedChapter.day.dayNumber}`}
                      title="Edit this learning day"
                      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-faint transition hover:bg-paper-50 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-300 disabled:opacity-40"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 font-sans text-[10px] text-ink-muted">
                    <Images className="h-3 w-3" />
                    {selectedChapter.images.length} existing{' '}
                    {pluralize(selectedChapter.images.length, 'page')}
                    <span className="h-2.5 w-px bg-ink/10" />
                    {selectedChapter.pageCount > 0
                      ? selectedChapter.startPage === selectedChapter.endPage
                        ? `p. ${selectedChapter.startPage}`
                        : `pp. ${selectedChapter.startPage}–${selectedChapter.endPage}`
                      : 'no pages yet'}
                  </div>
                </div>
              ) : null}

              <div className="mt-5 space-y-2 border-t border-ink/8 pt-4 font-sans text-[11px] text-ink-muted">
                <Row label="Images ready" value={`${validCandidates.length}`} />
                <Row label="File size" value={formatBytes(totalBytes)} />
                <Row label="Order" value="As added" />
              </div>

              {uploading && progress ? (
                <div className="mt-4 rounded-xl border border-clay-200 bg-clay-50/70 px-3.5 py-3">
                  <div className="flex items-center justify-between gap-3 font-sans text-[10.5px] font-semibold text-ink-soft">
                    <span className="min-w-0 truncate">
                      Adding {progress.completed}/{progress.total}
                    </span>
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-clay-600" />
                  </div>
                  <ProgressBar
                    value={(progress.completed / Math.max(1, progress.total)) * 100}
                    className="mt-2"
                    label="Upload progress"
                  />
                  <p className="mt-1.5 truncate text-[9.5px] text-ink-faint">
                    {progress.fileName || 'Preparing images…'}
                  </p>
                </div>
              ) : null}

              <Button
                className="mt-4 w-full"
                size="lg"
                onClick={handleUpload}
                disabled={
                  uploading ||
                  reading ||
                  !selectedDayId ||
                  validCandidates.length === 0
                }
                loading={uploading}
              >
                <UploadCloud className="h-4 w-4" />
                {validCandidates.length > 0
                  ? `Add ${validCandidates.length} ${pluralize(validCandidates.length, 'page')}`
                  : 'Add pages'}
              </Button>

              {candidates.length === 0 && document.totalPages > 0 ? (
                <Link to={`/books/${book.id}/read`} className="mt-2 block">
                  <Button variant="ghost" size="sm" className="w-full">
                    <BookOpen className="h-3.5 w-3.5" /> Read the finished pages
                  </Button>
                </Link>
              ) : null}

              <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-ink-faint">
                <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0" />
                Images stay on this device. Nothing is uploaded to the internet.
              </p>
            </div>
          </aside>
        </div>
      )}

      <DayFormModal
        open={dayModalOpen}
        onClose={() => {
          setDayModalOpen(false)
          setDayToEdit(null)
        }}
        bookId={book.id}
        days={document.days}
        day={dayToEdit}
        onSaved={(day) => setSelectedDayId(day.id)}
      />

      {uploading ? (
        <button
          type="button"
          aria-label="Upload in progress"
          onClick={() => undefined}
          className="fixed inset-0 z-40 cursor-wait bg-transparent"
          tabIndex={-1}
        />
      ) : null}
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span>{label}</span>
      <span className="font-semibold tabular-nums text-ink">{value}</span>
    </div>
  )
}
