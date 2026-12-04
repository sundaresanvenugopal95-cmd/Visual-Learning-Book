import JSZip from 'jszip'
import { createId, createBookmarkId } from '@/lib/id'
import { BACKUP_FORMAT, BACKUP_VERSION } from '@/lib/constants'
import {
  detectImageMime,
  extensionForMime,
  isSupportedImageMime,
  prepareImageAsset,
} from '@/lib/image'
import { buildBookDocument } from '@/models/bookDocument'
import {
  backupManifestSchema,
  zodErrorMessage,
  type ValidatedBackupManifest,
} from '@/models/schemas'
import type {
  BackupManifest,
  Book,
  Bookmark,
  ExportBookRecord,
  ImportSummary,
  LearningDay,
  LearningImage,
  ReadingProgress,
} from '@/models/types'
import { db } from './db'
import { deleteAssetKeys, writePreparedAssets } from './assets'
import { assetStore } from './storage'

const MAX_IMPORT_BYTES = 3 * 1024 * 1024 * 1024
const MAX_MANIFEST_BYTES = 12 * 1024 * 1024

export interface ExportProgress {
  completed: number
  total: number
  label: string
}

export interface ImportProgress {
  completed: number
  total: number
  label: string
}

function assetFileName(prefix: 'images' | 'covers', id: string, mimeType: string): string {
  return `${prefix}/${id}.${extensionForMime(mimeType)}`
}

function serializeBook(
  book: Book,
  days: LearningDay[],
  images: LearningImage[],
  progress: ReadingProgress | null,
  bookmarks: Bookmark[],
): ExportBookRecord {
  const record: ExportBookRecord = {
    book: {
      id: book.id,
      title: book.title,
      description: book.description,
      accent: book.accent,
      createdAt: book.createdAt,
      updatedAt: book.updatedAt,
      cover: null,
    },
    days,
    images: images.map((image) => ({
      id: image.id,
      bookId: image.bookId,
      dayId: image.dayId,
      order: image.order,
      fileName: image.fileName,
      mimeType: image.mimeType,
      size: image.size,
      width: image.width,
      height: image.height,
      createdAt: image.createdAt,
      updatedAt: image.updatedAt,
      file: assetFileName('images', image.id, image.mimeType),
    })),
    progress,
    bookmarks,
  }

  if (book.cover) {
    const file = assetFileName('covers', book.id, book.cover.mimeType)
    record.book.cover = {
      mimeType: book.cover.mimeType,
      fileName: book.cover.fileName,
      size: book.cover.size,
      width: book.cover.width,
      height: book.cover.height,
      file,
    }
  }

  return record
}

interface ArchiveBook {
  book: Book
  days: LearningDay[]
  images: LearningImage[]
  progress: ReadingProgress | null
  bookmarks: Bookmark[]
}

async function buildArchive(
  bookIds: string[],
  scope: 'book' | 'all',
  onProgress?: (progress: ExportProgress) => void,
): Promise<Blob> {
  const zip = new JSZip()
  const manifestBooks: ExportBookRecord[] = []
  const records: ArchiveBook[] = []

  for (const bookId of bookIds) {
    const [book, days, images, progress, bookmarks] = await Promise.all([
      db.books.get(bookId),
      db.days.where('bookId').equals(bookId).toArray(),
      db.images.where('bookId').equals(bookId).toArray(),
      db.progress.get(bookId),
      db.bookmarks.where('bookId').equals(bookId).toArray(),
    ])
    if (!book) throw new Error('A book no longer exists in your library.')
    records.push({ book, days, images, progress: progress ?? null, bookmarks })
  }

  const totalAssets = records.reduce(
    (sum, record) => sum + record.images.length + (record.book.cover ? 1 : 0),
    0,
  )
  let completed = 0

  for (const record of records) {
    const { book, days, images, progress, bookmarks } = record
    const serialized = serializeBook(book, days, images, progress, bookmarks)

    if (book.cover) {
      onProgress?.({ completed, total: totalAssets, label: book.title })
      const coverBlob = await assetStore.read(book.cover.originalKey)
      if (!coverBlob) throw new Error(`The cover for "${book.title}" is missing.`)
      const coverPath = assetFileName('covers', book.id, book.cover.mimeType)
      zip.file(coverPath, coverBlob, {
        compression: 'STORE',
        date: new Date(book.createdAt),
      })
      completed += 1
      onProgress?.({ completed, total: totalAssets, label: book.title })
    }

    for (const image of images) {
      onProgress?.({ completed, total: totalAssets, label: image.fileName })
      const blob = await assetStore.read(image.originalKey)
      if (!blob) throw new Error(`An image for "${book.title}" is missing from local storage.`)
      const path = assetFileName('images', image.id, image.mimeType)
      zip.file(path, blob, { compression: 'STORE', date: new Date(image.createdAt) })
      completed += 1
      onProgress?.({ completed, total: totalAssets, label: image.fileName })
    }

    manifestBooks.push(serialized)
  }

  const manifest: BackupManifest = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    scope,
    exportedAt: new Date().toISOString(),
    app: 'Visual Learning Book',
    books: manifestBooks,
  }

  zip.file('manifest.json', JSON.stringify(manifest, null, 2), { compression: 'DEFLATE' })
  zip.file(
    'README.txt',
    [
      'Visual Learning Book — portable backup',
      '',
      'This archive contains book metadata (manifest.json) and the original learning images.',
      'Open Visual Learning Book → Backup → Import backup to restore it.',
      'Derivative thumbnails are regenerated on import, so original image quality is preserved.',
      '',
      `Exported: ${manifest.exportedAt}`,
      `Books: ${manifestBooks.length}`,
      `Scope: ${scope}`,
    ].join('\n'),
    { compression: 'DEFLATE' },
  )

  onProgress?.({ completed: totalAssets, total: totalAssets, label: 'Writing archive…' })
  return zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  })
}

export async function exportBookArchive(
  bookId: string,
  onProgress?: (progress: ExportProgress) => void,
): Promise<Blob> {
  return buildArchive([bookId], 'book', onProgress)
}

export async function exportAllArchive(
  onProgress?: (progress: ExportProgress) => void,
): Promise<Blob> {
  const books = await db.books.toArray()
  if (books.length === 0) throw new Error('There is nothing to export yet.')
  return buildArchive(
    books.map((book) => book.id),
    'all',
    onProgress,
  )
}

function validateReferences(manifest: ValidatedBackupManifest, zip: JSZip): number {
  const paths = new Set(Object.keys(zip.files))
  let declaredBytes = 0
  const allBookIds = new Set<string>()
  const allImageIds = new Set<string>()
  const allAssetPaths = new Set<string>()

  for (const record of manifest.books) {
    if (allBookIds.has(record.book.id)) {
      throw new Error('The backup contains duplicate book identifiers.')
    }
    allBookIds.add(record.book.id)

    const dayIds = new Set(record.days.map((day) => day.id))
    if (dayIds.size !== record.days.length) {
      throw new Error('The backup contains duplicate chapter identifiers.')
    }
    for (const day of record.days) {
      if (day.bookId !== record.book.id) {
        throw new Error('A chapter is linked to the wrong book in the backup.')
      }
    }

    const imageIds = new Set(record.images.map((image) => image.id))
    if (imageIds.size !== record.images.length) {
      throw new Error('The backup contains duplicate image identifiers.')
    }
    for (const image of record.images) {
      if (allImageIds.has(image.id)) {
        throw new Error('The backup contains duplicate image identifiers.')
      }
      allImageIds.add(image.id)
      if (image.bookId !== record.book.id || !dayIds.has(image.dayId)) {
        throw new Error('An image is linked to the wrong book or chapter in the backup.')
      }
      if (allAssetPaths.has(image.file)) {
        throw new Error('The backup reuses an image file for multiple pages.')
      }
      allAssetPaths.add(image.file)
      if (!isSupportedImageMime(image.mimeType)) {
        throw new Error('The backup contains an unsupported image type.')
      }
      const expected = extensionForMime(image.mimeType)
      if (!image.file.endsWith(`.${expected}`)) {
        throw new Error('An image file extension does not match its contents in the backup.')
      }
      if (!paths.has(image.file)) {
        throw new Error(`A backup image is missing: ${image.file}`)
      }
      if (image.size <= 0) throw new Error('The backup contains an empty image file.')
      declaredBytes += image.size
    }

    for (const bookmark of record.bookmarks) {
      if (bookmark.bookId !== record.book.id || !imageIds.has(bookmark.imageId)) {
        throw new Error('A bookmark points to a missing page in the backup.')
      }
    }

    if (record.progress) {
      if (record.progress.bookId !== record.book.id) {
        throw new Error('Reading progress points to the wrong book.')
      }
      if (record.progress.imageId && !imageIds.has(record.progress.imageId)) {
        throw new Error('Reading progress points to a missing image.')
      }
    }

    if (record.book.cover) {
      const expected = extensionForMime(record.book.cover.mimeType)
      if (!record.book.cover.file.endsWith(`.${expected}`)) {
        throw new Error('The cover file extension does not match its contents.')
      }
      if (allAssetPaths.has(record.book.cover.file)) {
        throw new Error('The backup reuses an asset file.')
      }
      allAssetPaths.add(record.book.cover.file)
      if (!paths.has(record.book.cover.file)) {
        throw new Error('The backup is missing a book cover image.')
      }
      if (record.book.cover.size <= 0) throw new Error('The backup contains an empty cover image.')
      declaredBytes += record.book.cover.size
    }
  }

  if (declaredBytes > MAX_IMPORT_BYTES) {
    throw new Error('This backup is too large to import on this device.')
  }
  return declaredBytes
}

async function readAndValidateAsset(
  zip: JSZip,
  path: string,
  expectedMime: string,
  expectedSize: number,
): Promise<Blob> {
  const entry = zip.file(path)
  if (!entry) throw new Error(`The backup is missing ${path}.`)
  const bytes = await entry.async('uint8array')
  if (bytes.byteLength !== expectedSize) {
    throw new Error(`The image ${path} is incomplete or has been modified.`)
  }
  const buffer = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buffer).set(bytes)
  const detected = detectImageMime(buffer)
  if (!detected || detected !== expectedMime) {
    throw new Error(`The image ${path} is not a valid ${expectedMime.replace('image/', '').toUpperCase()} file.`)
  }
  return new Blob([buffer], { type: expectedMime })
}

function uniqueTitle(title: string, existingTitles: Set<string>): string {
  if (!existingTitles.has(title)) {
    existingTitles.add(title)
    return title
  }
  let candidate = `${title} (Imported)`
  let counter = 2
  while (existingTitles.has(candidate)) {
    candidate = `${title} (Imported ${counter})`
    counter += 1
  }
  existingTitles.add(candidate)
  return candidate
}

export async function importArchive(
  file: File,
  onProgress?: (progress: ImportProgress) => void,
): Promise<ImportSummary> {
  if (file.size > MAX_IMPORT_BYTES) {
    throw new Error('This backup is too large to import on this device.')
  }
  onProgress?.({ completed: 0, total: 1, label: 'Reading archive…' })

  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer(), { checkCRC32: false })
  } catch {
    throw new Error('This is not a valid ZIP archive.')
  }

  const manifestEntry = zip.file('manifest.json')
  if (!manifestEntry) {
    throw new Error('The ZIP does not contain a Visual Learning Book manifest.')
  }
  if (Object.keys(zip.files).length > 200_000) {
    throw new Error('This archive contains too many files.')
  }

  const manifestText = await manifestEntry.async('string')
  if (new Blob([manifestText]).size > MAX_MANIFEST_BYTES) {
    throw new Error('The backup manifest is too large.')
  }

  let raw: unknown
  try {
    raw = JSON.parse(manifestText)
  } catch {
    throw new Error('The backup manifest is not valid JSON.')
  }

  const parsed = backupManifestSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error(`This backup is not valid. ${zodErrorMessage(parsed.error)}`)
  }
  const manifest = parsed.data
  if (manifest.books.length === 0) throw new Error('This backup does not contain any books.')

  const declaredBytes = validateReferences(manifest, zip)
  const totalImages = manifest.books.reduce((sum, record) => sum + record.images.length, 0)
  onProgress?.({ completed: 0, total: totalImages + manifest.books.length, label: 'Validating images…' })

  // Validate the bytes of every asset before touching the library.
  const validated = new Map<string, Blob>()
  for (const record of manifest.books) {
    if (record.book.cover) {
      const blob = await readAndValidateAsset(
        zip,
        record.book.cover.file,
        record.book.cover.mimeType,
        record.book.cover.size,
      )
      validated.set(record.book.cover.file, blob)
    }
    for (const image of record.images) {
      const blob = await readAndValidateAsset(zip, image.file, image.mimeType, image.size)
      validated.set(image.file, blob)
    }
  }

  if (declaredBytes > MAX_IMPORT_BYTES) {
    throw new Error('This backup exceeds the safe import size for this device.')
  }

  const existingBooks = await db.books.toArray()
  const existingTitles = new Set(existingBooks.map((book) => book.title))
  const createdAssetKeys: string[] = []
  const importedBooks: Book[] = []
  const importedDays: LearningDay[] = []
  const importedImages: LearningImage[] = []
  const importedBookmarks: Bookmark[] = []
  const importedProgress: ReadingProgress[] = []
  let completed = 0

  try {
    for (const record of manifest.books) {
      const newBookId = createId()
      const dayIdMap = new Map<string, string>()
      const imageIdMap = new Map<string, string>()

      for (const day of record.days) dayIdMap.set(day.id, createId())
      for (const image of record.images) imageIdMap.set(image.id, createId())

      const timestamp = new Date().toISOString()
      let cover: Book['cover'] = null

      if (record.book.cover) {
        const blob = validated.get(record.book.cover.file)
        if (!blob) throw new Error('A book cover was lost while validating the backup.')
        onProgress?.({ completed, total: totalImages + manifest.books.length, label: record.book.title })
        const file = new File([blob], record.book.cover.fileName, {
          type: record.book.cover.mimeType,
        })
        const prepared = await prepareImageAsset(file)
        const keys = await writePreparedAssets(`covers/${newBookId}/${createId()}`, prepared)
        createdAssetKeys.push(keys.originalKey, keys.displayKey, keys.thumbnailKey)
        cover = {
          ...keys,
          mimeType: prepared.mimeType,
          fileName: prepared.fileName,
          size: prepared.size,
          width: prepared.width,
          height: prepared.height,
        }
      }

      const book: Book = {
        id: newBookId,
        title: uniqueTitle(record.book.title, existingTitles),
        description: record.book.description,
        accent: record.book.accent,
        cover,
        createdAt: record.book.createdAt,
        updatedAt: timestamp,
      }

      const days: LearningDay[] = record.days.map((day) => ({
        ...day,
        id: dayIdMap.get(day.id) as string,
        bookId: newBookId,
      }))

      const images: LearningImage[] = []
      for (const image of record.images) {
        const blob = validated.get(image.file)
        if (!blob) throw new Error('An image was lost while validating the backup.')
        onProgress?.({
          completed,
          total: totalImages + manifest.books.length,
          label: `Rebuilding ${image.fileName}`,
        })
        const file = new File([blob], image.fileName, { type: image.mimeType })
        const prepared = await prepareImageAsset(file)
        const imageId = imageIdMap.get(image.id) as string
        const keys = await writePreparedAssets(`images/${newBookId}/${imageId}`, prepared)
        createdAssetKeys.push(keys.originalKey, keys.displayKey, keys.thumbnailKey)
        images.push({
          id: imageId,
          bookId: newBookId,
          dayId: dayIdMap.get(image.dayId) as string,
          order: image.order,
          fileName: prepared.fileName,
          mimeType: prepared.mimeType,
          size: prepared.size,
          width: prepared.width,
          height: prepared.height,
          ...keys,
          createdAt: image.createdAt,
          updatedAt: timestamp,
        })
        completed += 1
        onProgress?.({
          completed,
          total: totalImages + manifest.books.length,
          label: `Rebuilding ${image.fileName}`,
        })
      }

      const document = buildBookDocument(book, days, images)
      const pageByImage = new Map(document.pages.map((page) => [page.image.id, page]))
      let progress: ReadingProgress | null = null
      if (record.progress && document.totalPages > 0) {
        const mappedImageId = record.progress.imageId
          ? imageIdMap.get(record.progress.imageId)
          : undefined
        const page = mappedImageId
          ? pageByImage.get(mappedImageId)
          : document.pages[Math.min(record.progress.currentPage, document.totalPages) - 1]
        const currentPage = page?.number ?? 0
        progress = {
          bookId: newBookId,
          currentPage,
          imageId: page?.image.id,
          totalPages: document.totalPages,
          percent: (currentPage / document.totalPages) * 100,
          lastReadAt: record.progress.lastReadAt,
        }
        importedProgress.push(progress)
      }

      for (const bookmark of record.bookmarks) {
        const mappedImageId = imageIdMap.get(bookmark.imageId)
        const page = mappedImageId ? pageByImage.get(mappedImageId) : null
        if (!page) continue
        importedBookmarks.push({
          id: createBookmarkId(),
          bookId: newBookId,
          imageId: page.image.id,
          pageNumber: page.number,
          label: bookmark.label,
          createdAt: bookmark.createdAt,
        })
      }

      importedBooks.push(book)
      importedDays.push(...days)
      importedImages.push(...images)
      completed += 1
      onProgress?.({
        completed,
        total: totalImages + manifest.books.length,
        label: `Imported ${book.title}`,
      })
    }

    await db.transaction(
      'rw',
      [db.books, db.days, db.images, db.bookmarks, db.progress],
      async () => {
        await db.books.bulkAdd(importedBooks)
        await db.days.bulkAdd(importedDays)
        await db.images.bulkAdd(importedImages)
        if (importedBookmarks.length) await db.bookmarks.bulkAdd(importedBookmarks)
        if (importedProgress.length) await db.progress.bulkPut(importedProgress)
      },
    )
  } catch (error) {
    await deleteAssetKeys(createdAssetKeys)
    throw error
  }

  return {
    books: importedBooks.length,
    days: importedDays.length,
    images: importedImages.length,
    bookmarks: importedBookmarks.length,
  }
}
