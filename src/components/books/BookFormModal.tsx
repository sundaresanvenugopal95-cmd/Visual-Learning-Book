import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Field, Input, Textarea } from '@/components/ui/Field'
import { useAssetUrl } from '@/hooks/useAssetUrl'
import { ACCENT_THEMES } from '@/lib/accent'
import { ACCENT_LABELS, MAX_IMAGE_BYTES } from '@/lib/constants'
import { formatBytes } from '@/lib/format'
import { inspectImageFile } from '@/lib/image'
import { createBook, updateBook } from '@/services/books'
import { useToast } from '@/context/ToastContext'
import type { Book, BookAccent } from '@/models/types'
import { cn } from '@/lib/cn'

interface BookFormModalProps {
  open: boolean
  onClose: () => void
  book?: Book | null
  onSaved?: (book: Book) => void
}

export function BookFormModal({ open, onClose, book, onSaved }: BookFormModalProps) {
  const formId = useId()
  const { toast } = useToast()
  const isEdit = Boolean(book)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [accent, setAccent] = useState<BookAccent>('clay')
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [removeCover, setRemoveCover] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [coverError, setCoverError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const existingCover = useAssetUrl(
    !removeCover && !coverFile ? book?.cover?.thumbnailKey : null,
  )

  useEffect(() => {
    if (!open) return
    setTitle(book?.title ?? '')
    setDescription(book?.description ?? '')
    setAccent(book?.accent ?? 'clay')
    setCoverFile(null)
    setRemoveCover(false)
    setError(null)
    setCoverError(null)
    setSaving(false)
  }, [open, book])

  useEffect(() => {
    if (!coverFile) {
      setCoverPreview(null)
      return
    }
    const url = URL.createObjectURL(coverFile)
    setCoverPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [coverFile])

  const previewUrl = coverPreview ?? (removeCover ? null : existingCover.url)

  const handleCoverChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setCoverError(null)
    try {
      await inspectImageFile(file)
      setCoverFile(file)
      setRemoveCover(false)
    } catch (nextError) {
      setCoverError(nextError instanceof Error ? nextError.message : 'That cover could not be used.')
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!title.trim()) {
      setError('Give your book a title.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      let saved: Book
      if (book) {
        saved = await updateBook(book.id, {
          title,
          description,
          accent,
          coverFile,
          removeCover,
        })
        toast('Book details updated.', 'success')
      } else {
        saved = await createBook({ title, description, accent, coverFile })
        toast('Your book is ready. Add your first learning day.', 'success')
      }
      onSaved?.(saved)
      onClose()
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Could not save this book.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit book' : 'Create a new book'}
      description={
        isEdit
          ? 'Update the cover, title, or purpose of this learning journey.'
          : 'Give your journey a home. You can add learning days and images next.'
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={saving}>
            {isEdit ? 'Save changes' : 'Create book'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-[150px_1fr]">
          <div>
            <span className="mb-1.5 block font-sans text-[12px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
              Cover
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="group relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded-[4px_10px_10px_4px] border border-dashed border-ink/20 bg-paper-200/60 text-ink-muted transition hover:border-clay-300 hover:bg-paper-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-400"
              aria-label={previewUrl ? 'Replace cover image' : 'Choose a cover image'}
            >
              {previewUrl ? (
                <>
                  <img src={previewUrl} alt="Book cover preview" className="h-full w-full object-cover" />
                  <span className="absolute inset-0 flex items-center justify-center bg-ink/35 opacity-0 transition group-hover:opacity-100">
                    <span className="rounded-full bg-paper-50 px-3 py-1.5 text-[11px] font-semibold text-ink">
                      Replace
                    </span>
                  </span>
                </>
              ) : (
                <span className="flex flex-col items-center gap-2 px-4 text-center">
                  <ImagePlus className="h-6 w-6" strokeWidth={1.5} />
                  <span className="text-[11px] font-medium leading-snug">
                    Add a cover
                    <br />
                    <span className="text-ink-faint">PNG, JPG or WebP</span>
                  </span>
                </span>
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={handleCoverChange}
            />
            {(coverFile || (book?.cover && !removeCover)) ? (
              <button
                type="button"
                onClick={() => {
                  setCoverFile(null)
                  setRemoveCover(Boolean(book?.cover))
                  setCoverError(null)
                }}
                className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted transition hover:text-[#8b352d]"
              >
                <Trash2 className="h-3 w-3" /> Remove cover
              </button>
            ) : null}
            {coverFile ? (
              <p className="mt-2 flex items-center gap-1 text-[10.5px] text-ink-faint">
                <Loader2 className="hidden h-3 w-3" />
                {coverFile.name} · {formatBytes(coverFile.size)}
              </p>
            ) : null}
            {coverError ? (
              <p role="alert" className="mt-2 text-[11px] font-medium text-[#9c3c34]">
                {coverError}
              </p>
            ) : null}
            <p className="mt-2 text-[10px] leading-relaxed text-ink-faint">
              Original quality kept. A thumbnail is generated for the shelf.
            </p>
          </div>

          <div className="space-y-4">
            <Field label="Book title" htmlFor="book-title">
              <Input
                id="book-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. JavaScript Learning Journey"
                maxLength={120}
                autoFocus
                required
              />
            </Field>
            <Field label="Description" htmlFor="book-description" hint={`${description.length}/2000`}>
              <Textarea
                id="book-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What are you learning in this book?"
                maxLength={2000}
                className="min-h-28"
              />
            </Field>
            <Field label="Cover style" hint="Used when no image cover is set">
              <div className="flex flex-wrap gap-2">
                {(Object.keys(ACCENT_THEMES) as BookAccent[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setAccent(key)}
                    aria-label={ACCENT_LABELS[key]}
                    aria-pressed={accent === key}
                    className={cn(
                      'flex items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-[11px] font-semibold transition',
                      accent === key
                        ? 'border-ink/30 bg-paper-50 text-ink'
                        : 'border-transparent bg-ink/5 text-ink-muted hover:bg-ink/8',
                    )}
                  >
                    <span
                      className="h-5 w-5 rounded-full border border-white/50"
                      style={{
                        background: `linear-gradient(135deg, ${ACCENT_THEMES[key].base}, ${ACCENT_THEMES[key].deep})`,
                      }}
                    />
                    {ACCENT_LABELS[key]}
                  </button>
                ))}
              </div>
            </Field>
          </div>
        </div>

        {error ? (
          <p role="alert" className="rounded-xl bg-[#fcf2f0] px-3.5 py-2.5 text-[12.5px] font-medium text-[#8b352d]">
            {error}
          </p>
        ) : null}
        <p className="flex items-center gap-2 text-[11px] text-ink-faint">
          <Upload className="h-3.5 w-3.5" /> Images up to {Math.round(MAX_IMAGE_BYTES / 1024 / 1024)} MB are supported.
        </p>
      </form>
    </Dialog>
  )
}
