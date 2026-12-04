import { Link } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Check,
  ImagePlus,
  Images,
  Pencil,
  Trash2,
} from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import type { BookChapter, LearningImage, ReadingProgress } from '@/models/types'
import { ImageTile } from './ImageTile'

interface DaySectionProps {
  chapter: BookChapter
  bookId: string
  index: number
  total: number
  progress: ReadingProgress | null
  expanded: boolean
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
  onMoveDay: (direction: -1 | 1) => void
  onAddImages: () => void
  onReorderImage: (imageId: string, direction: -1 | 1) => void
  onReplaceImage: (image: LearningImage, file: File) => void
  onDeleteImage: (image: LearningImage) => void
}

export function DaySection({
  chapter,
  bookId,
  index,
  total,
  progress,
  expanded,
  onToggle,
  onEdit,
  onDelete,
  onMoveDay,
  onAddImages,
  onReorderImage,
  onReplaceImage,
  onDeleteImage,
}: DaySectionProps) {
  const { day, images, startPage, endPage, pageCount } = chapter
  const completed =
    pageCount > 0 && progress ? progress.currentPage >= endPage : false
  const inProgress =
    pageCount > 0 &&
    progress &&
    progress.currentPage >= startPage &&
    progress.currentPage < endPage &&
    !completed
  const pageLabel =
    pageCount === 0
      ? 'No pages yet'
      : pageCount === 1
        ? `Page ${startPage}`
        : `Pages ${startPage}–${endPage}`
  const visibleImages = expanded ? images : images.slice(0, 4)

  return (
    <article className="overflow-hidden rounded-[20px] border border-ink/8 bg-paper-50/55 transition hover:border-ink/12">
      <div className="flex items-start gap-3 px-4 py-4 sm:gap-4 sm:px-5 sm:py-5">
        <button
          type="button"
          onClick={onToggle}
          className="mt-0.5 flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-paper-200/80 text-ink transition hover:bg-paper-300/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-400 sm:h-12 sm:w-12"
          aria-label={expanded ? `Collapse day ${day.dayNumber}` : `Expand day ${day.dayNumber}`}
          aria-expanded={expanded}
        >
          <span className="font-sans text-[7px] font-bold uppercase tracking-[0.12em] text-ink-faint">
            Day
          </span>
          <span className="font-serif text-[18px] font-medium leading-none text-ink">
            {day.dayNumber}
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="font-serif text-[19px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[21px]">
              {day.title}
            </h3>
            {completed ? (
              <Badge tone="forest">
                <Check className="h-2.5 w-2.5" /> Read
              </Badge>
            ) : inProgress ? (
              <Badge tone="clay">Reading</Badge>
            ) : null}
          </div>
          {day.description ? (
            <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-ink-muted sm:text-[12.5px]">
              {day.description}
            </p>
          ) : null}
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-[10.5px] font-medium text-ink-faint">
            <span className="inline-flex items-center gap-1">
              <Images className="h-3 w-3" /> {images.length} {images.length === 1 ? 'image' : 'images'}
            </span>
            <span className="h-2.5 w-px bg-ink/10" />
            <span>{pageLabel}</span>
          </p>
        </div>

        <div className="hidden items-center gap-1 sm:flex">
          <IconAction
            label="Move chapter up"
            onClick={() => onMoveDay(-1)}
            disabled={index === 0}
            icon={<ArrowUp className="h-3.5 w-3.5" />}
          />
          <IconAction
            label="Move chapter down"
            onClick={() => onMoveDay(1)}
            disabled={index === total - 1}
            icon={<ArrowDown className="h-3.5 w-3.5" />}
          />
        </div>
        <button
          type="button"
          onClick={onToggle}
          className={cn(
            'mt-1 rounded-full p-1.5 text-ink-faint transition hover:bg-ink/5 hover:text-ink',
            expanded && 'rotate-180',
          )}
          aria-label={expanded ? 'Collapse chapter' : 'Expand chapter'}
          aria-expanded={expanded}
        >
          <ChevronDown className="h-4 w-4 transition-transform" />
        </button>
      </div>

      {visibleImages.length > 0 ? (
        <div className="px-4 pb-4 sm:px-5 sm:pb-5">
          <div
            className={cn(
              'grid gap-2',
              expanded
                ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'
                : 'grid-cols-4 sm:grid-cols-5 lg:grid-cols-6',
            )}
          >
            {visibleImages.map((image) => (
              <ImageTile
                key={image.id}
                image={image}
                index={images.indexOf(image)}
                total={images.length}
                compact={!expanded}
                onMove={(direction) => onReorderImage(image.id, direction)}
                onReplace={(file) => onReplaceImage(image, file)}
                onDelete={() => onDeleteImage(image)}
              />
            ))}
            {!expanded && images.length > 4 ? (
              <button
                type="button"
                onClick={onToggle}
                className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-ink/12 bg-paper-100/50 font-sans text-[11px] font-semibold text-ink-muted transition hover:border-clay-300 hover:text-clay-600"
              >
                +{images.length - 4}
                <span className="text-[9px] font-medium text-ink-faint">more</span>
              </button>
            ) : null}
          </div>

          {expanded ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button variant="soft" size="sm" onClick={onAddImages}>
                <ImagePlus className="h-3.5 w-3.5" /> Add images
              </Button>
              <Link to={`/books/${bookId}/upload?day=${day.id}`}>
                <Button variant="ghost" size="sm">
                  Open upload
                </Button>
              </Link>
              <span className="ml-auto flex items-center gap-1">
                <Button variant="ghost" size="sm" onClick={onEdit}>
                  <Pencil className="h-3.5 w-3.5" /> Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onDelete}
                  className="text-[#8b352d] hover:bg-[#8b352d]/8 hover:text-[#7a2b24]"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              </span>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="px-4 pb-4 sm:px-5 sm:pb-5">
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-ink/12 bg-paper-100/40 px-4 py-4 sm:flex-row sm:items-center">
            <p className="text-[12px] text-ink-muted">
              This chapter has no pages yet. Add its first learning image.
            </p>
            <div className="flex gap-2">
              <Button variant="soft" size="sm" onClick={onAddImages}>
                <ImagePlus className="h-3.5 w-3.5" /> Add images
              </Button>
              <Button variant="ghost" size="sm" onClick={onEdit}>
                Edit
              </Button>
              <Button variant="ghost" size="sm" onClick={onDelete} className="text-[#8b352d]">
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-ink/6 px-4 py-2.5 sm:hidden">
        <span className="font-sans text-[9px] font-bold uppercase tracking-[0.12em] text-ink-faint">
          Day {day.dayNumber}
        </span>
        <div className="flex items-center gap-1">
          <IconAction
            label="Move chapter up"
            onClick={() => onMoveDay(-1)}
            disabled={index === 0}
            icon={<ArrowUp className="h-3.5 w-3.5" />}
          />
          <IconAction
            label="Move chapter down"
            onClick={() => onMoveDay(1)}
            disabled={index === total - 1}
            icon={<ArrowDown className="h-3.5 w-3.5" />}
          />
          <IconAction label="Edit chapter" onClick={onEdit} icon={<Pencil className="h-3.5 w-3.5" />} />
          <IconAction label="Delete chapter" onClick={onDelete} icon={<Trash2 className="h-3.5 w-3.5" />} />
        </div>
      </div>
    </article>
  )
}

function IconAction({
  label,
  onClick,
  icon,
  disabled,
}: {
  label: string
  onClick: () => void
  icon: React.ReactNode
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="rounded-full p-1.5 text-ink-faint transition hover:bg-ink/5 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay-400 disabled:pointer-events-none disabled:opacity-25"
    >
      {icon}
    </button>
  )
}
