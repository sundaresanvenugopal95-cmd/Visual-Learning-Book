import { createId } from '@/lib/id'
import { prepareImageAsset } from '@/lib/image'
import type { Book, BookAccent, BookFormValues } from '@/models/types'
import { db } from './db'
import { deleteAssetKeys, writePreparedAssets } from './assets'

function now(): string {
  return new Date().toISOString()
}

function cleanTitle(value: string): string {
  const title = value.trim()
  if (!title) throw new Error('A book title is required.')
  return title
}

async function createCover(
  bookId: string,
  file: File,
): Promise<Book['cover']> {
  const prepared = await prepareImageAsset(file)
  const keys = await writePreparedAssets(`covers/${bookId}/${createId()}`, prepared)
  return {
    ...keys,
    mimeType: prepared.mimeType,
    fileName: prepared.fileName,
    size: prepared.size,
    width: prepared.width,
    height: prepared.height,
  }
}

export interface CreateBookInput {
  title: string
  description?: string
  accent?: BookAccent
  coverFile?: File | null
}

export async function createBook(input: CreateBookInput): Promise<Book> {
  const bookId = createId()
  const createdAt = now()
  let cover: Book['cover'] = null

  try {
    if (input.coverFile) cover = await createCover(bookId, input.coverFile)
    const book: Book = {
      id: bookId,
      title: cleanTitle(input.title),
      description: input.description?.trim() ?? '',
      accent: input.accent ?? 'clay',
      cover,
      createdAt,
      updatedAt: createdAt,
    }
    await db.books.add(book)
    return book
  } catch (error) {
    if (cover) {
      await deleteAssetKeys([cover.originalKey, cover.displayKey, cover.thumbnailKey])
    }
    throw error
  }
}

export async function updateBook(
  bookId: string,
  values: BookFormValues,
): Promise<Book> {
  const book = await db.books.get(bookId)
  if (!book) throw new Error('This book no longer exists.')

  let nextCover = book.cover
  let newKeys: Array<string> = []

  if (values.coverFile) {
    const created = await createCover(bookId, values.coverFile)
    nextCover = created
    if (created) newKeys = [created.originalKey, created.displayKey, created.thumbnailKey]
  } else if (values.removeCover) {
    nextCover = null
  }

  const updated: Book = {
    ...book,
    title: cleanTitle(values.title),
    description: values.description.trim(),
    accent: values.accent,
    cover: nextCover,
    updatedAt: now(),
  }

  try {
    await db.books.put(updated)
  } catch (error) {
    await deleteAssetKeys(newKeys)
    throw error
  }

  if (book.cover && book.cover !== nextCover) {
    await deleteAssetKeys([
      book.cover.originalKey,
      book.cover.displayKey,
      book.cover.thumbnailKey,
    ])
  }

  return updated
}

export async function deleteBook(bookId: string): Promise<void> {
  const [book, images, bookmarks] = await Promise.all([
    db.books.get(bookId),
    db.images.where('bookId').equals(bookId).toArray(),
    db.bookmarks.where('bookId').equals(bookId).toArray(),
  ])

  await db.transaction(
    'rw',
    [db.books, db.days, db.images, db.bookmarks, db.progress],
    async () => {
      await db.books.delete(bookId)
      await db.days.where('bookId').equals(bookId).delete()
      await db.images.where('bookId').equals(bookId).delete()
      await db.bookmarks.where('bookId').equals(bookId).delete()
      await db.progress.delete(bookId)
    },
  )

  const keys: string[] = []
  if (book?.cover) {
    keys.push(book.cover.originalKey, book.cover.displayKey, book.cover.thumbnailKey)
  }
  for (const image of images) {
    keys.push(image.originalKey, image.displayKey, image.thumbnailKey)
  }
  void bookmarks
  await deleteAssetKeys(keys)
}

export async function touchBook(bookId: string, at = now()): Promise<void> {
  await db.books.update(bookId, { updatedAt: at })
}
