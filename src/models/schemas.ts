import { z } from 'zod'
import { BOOK_ACCENTS } from './types'
import { BACKUP_FORMAT, BACKUP_VERSION, SUPPORTED_IMAGE_TYPES } from '@/lib/constants'

const isoDate = z.string().min(10).max(40)
const id = z.string().min(1).max(128)
const shortText = z.string().max(240)
const longText = z.string().max(5000)
const mime = z.enum(SUPPORTED_IMAGE_TYPES)
const filePath = z
  .string()
  .min(3)
  .max(260)
  .regex(/^(images|covers)\/[A-Za-z0-9._-]+$/, 'Unsafe asset path')

export const bookCoverSchema = z.object({
  originalKey: z.string().min(1).max(300),
  displayKey: z.string().min(1).max(300),
  thumbnailKey: z.string().min(1).max(300),
  mimeType: mime,
  fileName: shortText,
  size: z.number().int().nonnegative(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
})

export const bookSchema = z.object({
  id,
  title: z.string().min(1).max(200),
  description: longText,
  accent: z.enum(BOOK_ACCENTS),
  cover: bookCoverSchema.nullable(),
  createdAt: isoDate,
  updatedAt: isoDate,
})

export const learningDaySchema = z.object({
  id,
  bookId: id,
  dayNumber: z.number().int().min(0).max(100000),
  title: z.string().min(1).max(200),
  description: longText,
  order: z.number().int().min(0),
  createdAt: isoDate,
  updatedAt: isoDate,
})

export const learningImageSchema = z.object({
  id,
  bookId: id,
  dayId: id,
  order: z.number().int().min(0),
  fileName: shortText,
  mimeType: mime,
  size: z.number().int().nonnegative(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  originalKey: z.string().min(1).max(300),
  displayKey: z.string().min(1).max(300),
  thumbnailKey: z.string().min(1).max(300),
  createdAt: isoDate,
  updatedAt: isoDate,
})

export const readingProgressSchema = z.object({
  bookId: id,
  currentPage: z.number().int().min(0),
  imageId: z.string().min(1).max(128).optional(),
  totalPages: z.number().int().min(0),
  percent: z.number().min(0).max(100),
  lastReadAt: isoDate,
})

export const bookmarkSchema = z.object({
  id,
  bookId: id,
  imageId: id,
  pageNumber: z.number().int().min(1),
  label: shortText,
  createdAt: isoDate,
})

export const exportBookSchema = z.object({
  book: z.object({
    id,
    title: z.string().min(1).max(200),
    description: longText,
    accent: z.enum(BOOK_ACCENTS),
    cover: z
      .object({
        mimeType: mime,
        fileName: shortText,
        size: z.number().int().nonnegative(),
        width: z.number().int().positive(),
        height: z.number().int().positive(),
        file: filePath,
      })
      .nullable(),
    createdAt: isoDate,
    updatedAt: isoDate,
  }),
  days: z.array(learningDaySchema).max(10000),
  images: z
    .array(
      learningImageSchema.omit({
        originalKey: true,
        displayKey: true,
        thumbnailKey: true,
      }).extend({ file: filePath }),
    )
    .max(50000),
  progress: readingProgressSchema.nullable(),
  bookmarks: z.array(bookmarkSchema).max(10000),
})

export const backupManifestSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(BACKUP_VERSION),
  scope: z.enum(['book', 'all']),
  exportedAt: isoDate,
  app: z.literal('Visual Learning Book'),
  books: z.array(exportBookSchema).max(500),
})

export type ValidatedBackupManifest = z.infer<typeof backupManifestSchema>

export function zodErrorMessage(error: z.ZodError): string {
  const issue = error.issues[0]
  if (!issue) return 'The file is not valid.'
  const path = issue.path.length ? `${issue.path.join('.')}: ` : ''
  return `${path}${issue.message}`
}
