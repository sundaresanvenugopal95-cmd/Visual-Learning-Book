import { useRef, type ChangeEvent } from 'react'
import { ChevronLeft, ChevronRight, ImageOff, Pencil, Trash2 } from 'lucide-react'
import { useAssetUrl } from '@/hooks/useAssetUrl'
import type { LearningImage } from '@/models/types'
import { cn } from '@/lib/cn'

export function ImageTile({
  image,
  index,
  total,
  onMove,
  onReplace,
  onDelete,
  compact = false,
}: {
  image: LearningImage
  index: number
  total: number
  onMove: (direction: -1 | 1) => void
  onReplace: (file: File) => void
  onDelete: () => void
  compact?: boolean
}) {
  const { url, loading, error } = useAssetUrl(image.thumbnailKey)
  const fileInput = useRef<HTMLInputElement>(null)

  const handleReplace = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) onReplace(file)
  }

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-xl border border-ink/10 bg-paper-200/60',
        compact ? 'aspect-[4/3]' : 'aspect-[4/3]',
      )}
    >
      {url ? (
        <img
          src={url}
          alt={image.fileName}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-ink-faint">
          {error ? <ImageOff className="h-5 w-5" /> : <span className="h-5 w-5 animate-pulse rounded bg-paper-300" />}
          <span className="max-w-[90%] truncate px-2 text-[9px]">
            {loading ? 'Loading image' : 'Image unavailable'}
          </span>
        </div>
      )}

      <span className="absolute left-2 top-2 rounded-full bg-ink/65 px-1.5 py-0.5 font-sans text-[9px] font-bold tabular-nums text-white/90 backdrop-blur">
        {index + 1}
      </span>

      <div className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-1 bg-gradient-to-t from-ink/80 via-ink/45 to-transparent p-1.5 pt-6 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        <TileButton
          label="Move image left"
          onClick={() => onMove(-1)}
          disabled={index === 0}
          icon={<ChevronLeft className="h-3.5 w-3.5" />}
        />
        <TileButton
          label="Move image right"
          onClick={() => onMove(1)}
          disabled={index === total - 1}
          icon={<ChevronRight className="h-3.5 w-3.5" />}
        />
        <TileButton
          label="Replace image"
          onClick={() => fileInput.current?.click()}
          icon={<Pencil className="h-3 w-3" />}
        />
        <TileButton
          label="Delete image"
          onClick={onDelete}
          icon={<Trash2 className="h-3 w-3" />}
          danger
        />
      </div>

      <input
        ref={fileInput}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={handleReplace}
        aria-label={`Replace ${image.fileName}`}
      />
    </div>
  )
}

function TileButton({
  label,
  icon,
  onClick,
  disabled,
  danger = false,
}: {
  label: string
  icon: React.ReactNode
  onClick: () => void
  disabled?: boolean
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        'rounded-full border border-white/15 bg-white/15 p-1.5 text-white backdrop-blur-sm transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:pointer-events-none disabled:opacity-25',
        danger && 'hover:bg-[#9c3c34]',
      )}
    >
      {icon}
    </button>
  )
}
