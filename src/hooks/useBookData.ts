import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import {
  buildBookDocument,
  getCompletedDays,
  getResumePage,
} from '@/models/bookDocument'
import type {
  Book,
  Bookmark,
  BookSummary,
  DashboardStats,
  LearningDay,
  LearningImage,
  ReadingProgress,
  ResolvedBookmark,
} from '@/models/types'
import { db } from '@/services/db'

export interface DashboardData {
  summaries: BookSummary[]
  recentBooks: BookSummary[]
  recentReads: BookSummary[]
  stats: DashboardStats
}

export interface BookDetailData {
  book: Book
  days: LearningDay[]
  images: LearningImage[]
  progress: ReadingProgress | null
  bookmarks: Bookmark[]
  resolvedBookmarks: ResolvedBookmark[]
  document: ReturnType<typeof buildBookDocument>
}

export function useDashboardData(): DashboardData | undefined {
  return useLiveQuery(async () => {
    const [books, days, images, progressRows] = await Promise.all([
      db.books.toArray(),
      db.days.toArray(),
      db.images.toArray(),
      db.progress.toArray(),
    ])

    const progressByBook = new Map(progressRows.map((row) => [row.bookId, row]))
    const daysByBook = new Map<string, LearningDay[]>()
    const imagesByBook = new Map<string, LearningImage[]>()

    for (const day of days) {
      const list = daysByBook.get(day.bookId) ?? []
      list.push(day)
      daysByBook.set(day.bookId, list)
    }
    for (const image of images) {
      const list = imagesByBook.get(image.bookId) ?? []
      list.push(image)
      imagesByBook.set(image.bookId, list)
    }

    const summaries: BookSummary[] = books.map((book) => {
      const bookDays = daysByBook.get(book.id) ?? []
      const bookImages = imagesByBook.get(book.id) ?? []
      const progress = progressByBook.get(book.id) ?? null
      const document = buildBookDocument(book, bookDays, bookImages)
      const resumePage = getResumePage(document, progress)
      const percent =
        document.totalPages > 0 ? (resumePage / document.totalPages) * 100 : 0
      return {
        book,
        days: bookDays,
        images: bookImages,
        progress,
        document,
        percent,
        completedDays: getCompletedDays(document, progress),
        lastReadAt: progress?.lastReadAt ?? null,
        updatedAt: book.updatedAt,
      }
    })

    const totalImages = summaries.reduce((sum, entry) => sum + entry.images.length, 0)
    const pagesRead = summaries.reduce(
      (sum, entry) => sum + Math.min(entry.images.length, entry.progress?.currentPage ?? 0),
      0,
    )
    const stats: DashboardStats = {
      totalBooks: books.length,
      totalDays: days.length,
      totalImages,
      totalPages: totalImages,
      completedDays: summaries.reduce((sum, entry) => sum + entry.completedDays, 0),
      overallProgress: totalImages > 0 ? (pagesRead / totalImages) * 100 : 0,
    }

    return {
      summaries,
      recentBooks: [...summaries].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      recentReads: summaries
        .filter((entry) => Boolean(entry.lastReadAt))
        .sort((a, b) => (b.lastReadAt ?? '').localeCompare(a.lastReadAt ?? '')),
      stats,
    }
  }, [])
}

export function useBookDetail(bookId: string | undefined): BookDetailData | null | undefined {
  return useLiveQuery(async () => {
    if (!bookId) return null
    const book = await db.books.get(bookId)
    if (!book) return null
    const [days, images, progress, bookmarks] = await Promise.all([
      db.days.where('bookId').equals(bookId).toArray(),
      db.images.where('bookId').equals(bookId).toArray(),
      db.progress.get(bookId),
      db.bookmarks.where('bookId').equals(bookId).toArray(),
    ])
    const document = buildBookDocument(book, days, images)
    const pagesByImage = new Map(document.pages.map((page) => [page.image.id, page]))
    const resolvedBookmarks: ResolvedBookmark[] = bookmarks
      .map((bookmark) => {
        const page = pagesByImage.get(bookmark.imageId) ?? null
        return {
          ...bookmark,
          page,
          resolvedPageNumber: page?.number ?? null,
        }
      })
      .filter((bookmark) => bookmark.page !== null)
      .sort((a, b) => (a.resolvedPageNumber ?? 0) - (b.resolvedPageNumber ?? 0))

    return {
      book,
      days,
      images,
      progress: progress ?? null,
      bookmarks,
      resolvedBookmarks,
      document,
    }
  }, [bookId])
}

export function useBookDocument(bookId: string | undefined) {
  const detail = useBookDetail(bookId)
  return useMemo(() => (detail ? detail.document : null), [detail])
}
