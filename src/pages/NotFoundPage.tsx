import { Link } from 'react-router-dom'
import { ArrowLeft, BookOpen } from 'lucide-react'
import { Button } from '@/components/ui/Button'

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 text-center">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-clay-100 text-clay-600">
        <BookOpen className="h-7 w-7" strokeWidth={1.4} />
      </div>
      <p className="font-sans text-[10px] font-bold uppercase tracking-[0.28em] text-clay-500">
        404 · a blank page
      </p>
      <h1 className="mt-3 font-serif text-4xl font-medium tracking-[-0.03em] text-ink">
        This page hasn&apos;t been written yet.
      </h1>
      <p className="mt-3 text-sm text-ink-muted">
        The address may be out of date, or the book may have been removed.
      </p>
      <Link to="/" className="mt-7">
        <Button>
          <ArrowLeft className="h-4 w-4" /> Back to your library
        </Button>
      </Link>
    </div>
  )
}
