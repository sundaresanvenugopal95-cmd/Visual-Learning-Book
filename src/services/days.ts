import { createId } from '@/lib/id'
import type { DayFormValues, LearningDay } from '@/models/types'
import { db } from './db'
import { deleteAssetKeys } from './assets'
import { touchBook } from './books'

function now(): string {
  return new Date().toISOString()
}

export interface CreateDayInput extends DayFormValues {
  bookId: string
}

export async function createDay(input: CreateDayInput): Promise<LearningDay> {
  const title = input.title.trim()
  if (!title) throw new Error('A chapter title is required.')
  if (!Number.isInteger(input.dayNumber) || input.dayNumber < 0) {
    throw new Error('Day number must be a whole number.')
  }

  const existing = await db.days.where('bookId').equals(input.bookId).toArray()
  const maxOrder = existing.reduce((max, day) => Math.max(max, day.order), -1)
  const timestamp = now()

  const day: LearningDay = {
    id: createId(),
    bookId: input.bookId,
    dayNumber: input.dayNumber,
    title,
    description: input.description.trim(),
    order: maxOrder + 1,
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  await db.days.add(day)
  await touchBook(input.bookId, timestamp)
  return day
}

export async function updateDay(
  dayId: string,
  values: DayFormValues,
): Promise<void> {
  const day = await db.days.get(dayId)
  if (!day) throw new Error('This learning day no longer exists.')
  const title = values.title.trim()
  if (!title) throw new Error('A chapter title is required.')
  if (!Number.isInteger(values.dayNumber) || values.dayNumber < 0) {
    throw new Error('Day number must be a whole number.')
  }

  const timestamp = now()
  await db.days.update(dayId, {
    dayNumber: values.dayNumber,
    title,
    description: values.description.trim(),
    updatedAt: timestamp,
  })
  await touchBook(day.bookId, timestamp)
}

export async function deleteDay(dayId: string): Promise<void> {
  const day = await db.days.get(dayId)
  if (!day) return

  const images = await db.images.where('dayId').equals(dayId).toArray()
  const imageIds = images.map((image) => image.id)
  const timestamp = now()

  await db.transaction(
    'rw',
    [db.days, db.images, db.bookmarks, db.progress],
    async () => {
      await db.days.delete(dayId)
      await db.images.where('dayId').equals(dayId).delete()
      for (const imageId of imageIds) {
        await db.bookmarks.where('imageId').equals(imageId).delete()
      }
      const progress = await db.progress.get(day.bookId)
      if (progress && progress.imageId && imageIds.includes(progress.imageId)) {
        const remaining = await db.images.where('bookId').equals(day.bookId).count()
        await db.progress.update(day.bookId, {
          imageId: undefined,
          currentPage: Math.min(progress.currentPage, remaining),
          totalPages: remaining,
          percent: remaining > 0 ? (Math.min(progress.currentPage, remaining) / remaining) * 100 : 0,
          lastReadAt: timestamp,
        })
      }
    },
  )

  const remainingDays = await db.days.where('bookId').equals(day.bookId).toArray()
  remainingDays.sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt))
  await db.days.bulkPut(
    remainingDays.map((entry, index) => ({
      ...entry,
      order: index,
    })),
  )

  await deleteAssetKeys(
    images.flatMap((image) => [image.originalKey, image.displayKey, image.thumbnailKey]),
  )
  await touchBook(day.bookId, timestamp)
}

export async function reorderDays(bookId: string, orderedIds: string[]): Promise<void> {
  const days = await db.days.where('bookId').equals(bookId).toArray()
  if (days.length !== orderedIds.length) {
    throw new Error('The chapter list changed. Refresh and try again.')
  }
  const idSet = new Set(days.map((day) => day.id))
  if (!orderedIds.every((id) => idSet.has(id))) {
    throw new Error('One of those chapters does not belong to this book.')
  }

  const timestamp = now()
  const updates = orderedIds.map((id, index) => ({
    ...(days.find((day) => day.id === id) as LearningDay),
    order: index,
    updatedAt: timestamp,
  }))
  await db.days.bulkPut(updates)
  await touchBook(bookId, timestamp)
}

export async function getNextDayNumber(bookId: string): Promise<number> {
  const days = await db.days.where('bookId').equals(bookId).toArray()
  if (days.length === 0) return 1
  return Math.max(...days.map((day) => day.dayNumber)) + 1
}
