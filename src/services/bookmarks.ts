import { createBookmarkId } from '@/lib/id'
import type { Bookmark, BookPage } from '@/models/types'
import { db } from './db'

export async function addBookmark(bookId: string, page: BookPage): Promise<Bookmark> {
  const existing = await db.bookmarks
    .where('[bookId+imageId]')
    .equals([bookId, page.image.id])
    .first()
  if (existing) return existing

  const bookmark: Bookmark = {
    id: createBookmarkId(),
    bookId,
    imageId: page.image.id,
    pageNumber: page.number,
    label: `Day ${page.day.dayNumber} · ${page.day.title}`,
    createdAt: new Date().toISOString(),
  }
  await db.bookmarks.add(bookmark)
  return bookmark
}

export async function removeBookmark(bookmarkId: string): Promise<void> {
  await db.bookmarks.delete(bookmarkId)
}

export async function removeBookmarkByImage(
  bookId: string,
  imageId: string,
): Promise<void> {
  const bookmark = await db.bookmarks
    .where('[bookId+imageId]')
    .equals([bookId, imageId])
    .first()
  if (bookmark) await db.bookmarks.delete(bookmark.id)
}

export async function clearBookBookmarks(bookId: string): Promise<void> {
  await db.bookmarks.where('bookId').equals(bookId).delete()
}
