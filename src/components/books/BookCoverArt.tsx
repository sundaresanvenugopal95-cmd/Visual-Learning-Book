import { useAssetUrl } from '@/hooks/useAssetUrl'
import { ACCENT_THEMES } from '@/lib/accent'
import { cn } from '@/lib/cn'
import type { Book } from '@/models/types'

interface BookCoverArtProps {
  book: Book
  dayCount: number
  className?: string
  variant?: 'card' | 'detail' | 'reader'
  priority?: boolean
}

export function BookCoverArt({
  book,
  dayCount,
  className,
  variant = 'card',
  priority = false,
}: BookCoverArtProps) {
  const theme = ACCENT_THEMES[book.accent]
  const coverKey =
    variant === 'card'
      ? book.cover?.thumbnailKey
      : book.cover?.displayKey ?? book.cover?.originalKey
  const { url, loading } = useAssetUrl(coverKey)
  const hasCover = Boolean(url)

  return (
    <div
      className={cn(
        'book-cover relative isolate aspect-[3/4] w-full overflow-hidden rounded-[3px_10px_10px_3px]',
        className,
      )}
      style={{
        backgroundColor: theme.base,
        color: theme.text,
        boxShadow: hasCover
          ? '0 1px 2px rgba(28,20,12,.25), 0 18px 38px -20px rgba(28,20,12,.65)'
          : '0 1px 2px rgba(28,20,12,.2), 0 16px 34px -18px rgba(28,20,12,.55)',
      }}
    >
      <div
        className="absolute inset-y-0 left-0 z-20 w-[7%] min-w-[8px]"
        style={{
          background: `linear-gradient(to right, ${theme.deep} 0%, ${theme.highlight}33 55%, ${theme.deep} 100%)`,
          boxShadow: 'inset -1px 0 0 rgba(255,255,255,.12)',
        }}
        aria-hidden
      />

      {hasCover ? (
        <>
          <img
            src={url ?? undefined}
            alt=""
            className={cn(
              'absolute inset-0 h-full w-full object-cover',
              loading && 'opacity-0',
            )}
            draggable={false}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
          />
          <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/30 via-black/0 to-black/10" />
          <div className="absolute inset-0 z-10 border border-white/15" />
        </>
      ) : (
        <TypographicCover theme={theme} book={book} dayCount={dayCount} />
      )}

      <div
        className="pointer-events-none absolute inset-0 z-30 opacity-[0.14] mix-blend-soft-light"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.5'/%3E%3C/svg%3E\")",
        }}
        aria-hidden
      />
    </div>
  )
}

function TypographicCover({
  theme,
  book,
  dayCount,
}: {
  theme: (typeof ACCENT_THEMES)[keyof typeof ACCENT_THEMES]
  book: Book
  dayCount: number
}) {
  return (
    <div
      className="absolute inset-0 z-0 flex flex-col items-center justify-center px-[15%] py-[12%] text-center"
      style={{
        background: `radial-gradient(circle at 62% 22%, ${theme.highlight}66, transparent 55%), linear-gradient(150deg, ${theme.base}, ${theme.deep})`,
      }}
    >
      <div
        className="pointer-events-none absolute inset-[6%] rounded-[2px] border opacity-40"
        style={{ borderColor: theme.foil }}
      />
      <div
        className="pointer-events-none absolute inset-[7.5%] rounded-[1px] border opacity-20"
        style={{ borderColor: theme.foil }}
      />
      <div className="book-cover-copy relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden">
        <span
          className="mb-[clamp(6px,3cqw,14px)] font-sans font-bold uppercase tracking-[0.3em] opacity-70"
          style={{ color: theme.foil, fontSize: 'clamp(6px, 2.6cqw, 9px)' }}
        >
          A visual learning book
        </span>
        <h2
          className="line-clamp-4 max-w-full break-words font-serif font-medium leading-[1.05] tracking-[-0.03em]"
          style={{ fontSize: 'clamp(16px, 9cqw, 34px)', overflowWrap: 'anywhere' }}
        >
          {book.title}
        </h2>
        <div className="book-cover-divider my-[clamp(8px,3.5cqw,16px)] flex items-center gap-2 opacity-60">
          <span className="h-px w-5" style={{ backgroundColor: theme.foil }} />
          <span className="h-1 w-1 rotate-45" style={{ backgroundColor: theme.foil }} />
          <span className="h-px w-5" style={{ backgroundColor: theme.foil }} />
        </div>
        {book.description ? (
          <p
            className="book-cover-description line-clamp-3 max-w-[92%] break-words font-serif italic leading-relaxed opacity-65"
            style={{ fontSize: 'clamp(9px, 3.4cqw, 12px)' }}
          >
            {book.description}
          </p>
        ) : null}
      </div>
      <div
        className="book-cover-footer relative z-10 font-sans font-semibold uppercase tracking-[0.22em] opacity-55"
        style={{ color: theme.foil, fontSize: 'clamp(6px, 2.4cqw, 8px)' }}
      >
        {dayCount > 0 ? `${dayCount} learning ${dayCount === 1 ? 'day' : 'days'}` : 'Your journey begins here'}
      </div>
    </div>
  )
}
