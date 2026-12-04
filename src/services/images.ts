import { createId } from '@/lib/id'
import { prepareImageAsset } from '@/lib/image'
import type { LearningImage } from '@/models/types'
import { db } from './db'
import { deleteAssetKeys, writePreparedAssets } from './assets'
import { touchBook } from './books'

function now(): string {
  return new Date().toISOString()
}

export interface ImageUploadFailure {
  fileName: string
  message: string
}

export interface ImageUploadResult {
  added: LearningImage[]
  failures: ImageUploadFailure[]
}

export interface UploadProgress {
  completed: number
  total: number
  fileName: string
}

export async function uploadImagesToDay(
  bookId: string,
  dayId: string,
  files: File[],
  onProgress?: (progress: UploadProgress) => void,
): Promise<ImageUploadResult> {
  const day = await db.days.get(dayId)
  if (!day || day.bookId !== bookId) throw new Error('This learning day no longer exists.')

  const existing = await db.images.where('dayId').equals(dayId).toArray()
  let order = existing.reduce((max, image) => Math.max(max, image.order), -1) + 1
  const added: LearningImage[] = []
  const failures: ImageUploadFailure[] = []

  for (let index = 0; index < files.length; index += 1) {
    const file = files[index]
    onProgress?.({ completed: index, total: files.length, fileName: file.name })
    let keys: string[] = []

    try {
      const prepared = await prepareImageAsset(file)
      const imageId = createId()
      const stored = await writePreparedAssets(`images/${bookId}/${imageId}`, prepared)
      keys = [stored.originalKey, stored.displayKey, stored.thumbnailKey]
      const timestamp = now()
      const image: LearningImage = {
        id: imageId,
        bookId,
        dayId,
        order,
        fileName: prepared.fileName,
        mimeType: prepared.mimeType,
        size: prepared.size,
        width: prepared.width,
        height: prepared.height,
        ...stored,
        createdAt: timestamp,
        updatedAt: timestamp,
      }
      await db.images.add(image)
      added.push(image)
      order += 1
      keys = []
    } catch (error) {
      await deleteAssetKeys(keys)
      failures.push({
        fileName: file.name,
        message: error instanceof Error ? error.message : 'Upload failed.',
      })
    }
  }

  if (added.length > 0) {
    const timestamp = now()
    await db.days.update(dayId, { updatedAt: timestamp })
    await touchBook(bookId, timestamp)
  }

  onProgress?.({
    completed: files.length,
    total: files.length,
    fileName: files[files.length - 1]?.name ?? '',
  })

  return { added, failures }
}

export async function replaceImage(imageId: string, file: File): Promise<LearningImage> {
  const image = await db.images.get(imageId)
  if (!image) throw new Error('This image no longer exists.')

  const prepared = await prepareImageAsset(file)
  const stored = await writePreparedAssets(
    `images/${image.bookId}/${image.id}/${createId()}`,
    prepared,
  )
  const newKeys = [stored.originalKey, stored.displayKey, stored.thumbnailKey]
  const timestamp = now()

  const updated: LearningImage = {
    ...image,
    fileName: prepared.fileName,
    mimeType: prepared.mimeType,
    size: prepared.size,
    width: prepared.width,
    height: prepared.height,
    ...stored,
    updatedAt: timestamp,
  }

  try {
    await db.images.put(updated)
  } catch (error) {
    await deleteAssetKeys(newKeys)
    throw error
  }

  await deleteAssetKeys([image.originalKey, image.displayKey, image.thumbnailKey])
  await db.days.update(image.dayId, { updatedAt: timestamp })
  await touchBook(image.bookId, timestamp)
  return updated
}

export async function deleteImage(imageId: string): Promise<void> {
  const image = await db.images.get(imageId)
  if (!image) return
  const timestamp = now()

  await db.transaction(
    'rw',
    [db.images, db.bookmarks, db.progress],
    async () => {
      await db.images.delete(imageId)
      await db.bookmarks.where('imageId').equals(imageId).delete()
      const progress = await db.progress.get(image.bookId)
      if (progress) {
        const remaining = await db.images.where('bookId').equals(image.bookId).count()
        const currentPage = Math.min(progress.currentPage, remaining)
        await db.progress.put({
          ...progress,
          imageId: progress.imageId === imageId ? undefined : progress.imageId,
          currentPage,
          totalPages: remaining,
          percent: remaining > 0 ? (currentPage / remaining) * 100 : 0,
          lastReadAt: timestamp,
        })
      }
    },
  )

  const siblings = await db.images.where('dayId').equals(image.dayId).toArray()
  siblings.sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt))
  await db.images.bulkPut(siblings.map((entry, index) => ({ ...entry, order: index })))

  await deleteAssetKeys([image.originalKey, image.displayKey, image.thumbnailKey])
  await db.days.update(image.dayId, { updatedAt: timestamp })
  await touchBook(image.bookId, timestamp)
}

export async function reorderImages(dayId: string, orderedIds: string[]): Promise<void> {
  const images = await db.images.where('dayId').equals(dayId).toArray()
  if (images.length !== orderedIds.length) {
    throw new Error('The image list changed. Refresh and try again.')
  }
  const byId = new Map(images.map((image) => [image.id, image]))
  if (!orderedIds.every((id) => byId.has(id))) {
    throw new Error('One of those images does not belong to this chapter.')
  }

  const timestamp = now()
  const updates = orderedIds.map((id, index) => ({
    ...(byId.get(id) as LearningImage),
    order: index,
    updatedAt: timestamp,
  }))
  await db.images.bulkPut(updates)
  const day = images[0] ? await db.days.get(images[0].dayId) : null
  if (day) {
    await db.days.update(day.id, { updatedAt: timestamp })
    await touchBook(day.bookId, timestamp)
  }
}

export async function moveImageToDay(imageId: string, dayId: string): Promise<void> {
  const image = await db.images.get(imageId)
  if (!image || image.dayId === dayId) return
  const target = await db.days.get(dayId)
  if (!target || target.bookId !== image.bookId) {
    throw new Error('That chapter does not belong to this book.')
  }

  const targetImages = await db.images.where('dayId').equals(dayId).toArray()
  const nextOrder = targetImages.reduce((max, entry) => Math.max(max, entry.order), -1) + 1
  const timestamp = now()

  await db.images.update(imageId, { dayId, order: nextOrder, updatedAt: timestamp })

  const oldSiblings = await db.images.where('dayId').equals(image.dayId).toArray()
  oldSiblings.sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt))
  await db.images.bulkPut(oldSiblings.map((entry, index) => ({ ...entry, order: index })))

  await db.days.update(image.dayId, { updatedAt: timestamp })
  await db.days.update(dayId, { updatedAt: timestamp })
  await touchBook(image.bookId, timestamp)
}
