import { clamp } from '@/lib/format'
import type { ReadingProgress } from '@/models/types'
import { db } from './db'

export async function saveProgress(
  bookId: string,
  currentPage: number,
  imageId: string | undefined,
  totalPages: number,
): Promise<ReadingProgress> {
  const safeTotal = Math.max(0, totalPages)
  const safePage = safeTotal === 0 ? 0 : clamp(Math.round(currentPage), 0, safeTotal)
  const percent = safeTotal === 0 ? 0 : (safePage / safeTotal) * 100
  const progress: ReadingProgress = {
    bookId,
    currentPage: safePage,
    imageId: safePage > 0 ? imageId : undefined,
    totalPages: safeTotal,
    percent,
    lastReadAt: new Date().toISOString(),
  }
  await db.progress.put(progress)
  return progress
}

export async function resetProgress(bookId: string): Promise<void> {
  await db.progress.delete(bookId)
}
