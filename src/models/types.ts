export const BOOK_ACCENTS = ['clay', 'forest', 'navy', 'plum'] as const
export type BookAccent = (typeof BOOK_ACCENTS)[number]

export interface BookCover {
  originalKey: string
  displayKey: string
  thumbnailKey: string
  mimeType: string
  fileName: string
  size: number
  width: number
  height: number
}

export interface Book {
  id: string
  title: string
  description: string
  accent: BookAccent
  cover: BookCover | null
  createdAt: string
  updatedAt: string
}

export interface LearningDay {
  id: string
  bookId: string
  dayNumber: number
  title: string
  description: string
  order: number
  createdAt: string
  updatedAt: string
}

export interface LearningImage {
  id: string
  bookId: string
  dayId: string
  order: number
  fileName: string
  mimeType: string
  size: number
  width: number
  height: number
  originalKey: string
  displayKey: string
  thumbnailKey: string
  createdAt: string
  updatedAt: string
}

export interface ReadingProgress {
  bookId: string
  /** 1-based image page. 0 means the reader is on the cover / not started. */
  currentPage: number
  /** The image currently in view, used to keep the position stable after reordering. */
  imageId?: string
  totalPages: number
  percent: number
  lastReadAt: string
}

export interface Bookmark {
  id: string
  bookId: string
  imageId: string
  /** Page number at the time the bookmark was created. Recalculated for display. */
  pageNumber: number
  label: string
  createdAt: string
}

export interface BookChapter {
  day: LearningDay
  images: LearningImage[]
  startPage: number
  endPage: number
  pageCount: number
  index: number
}

export interface BookPage {
  number: number
  image: LearningImage
  day: LearningDay
  chapterIndex: number
}

export interface BookDocument {
  book: Book
  days: LearningDay[]
  chapters: BookChapter[]
  pages: BookPage[]
  totalPages: number
  totalDays: number
}

export interface ResolvedBookmark extends Bookmark {
  page: BookPage | null
  resolvedPageNumber: number | null
}

export interface DashboardStats {
  totalBooks: number
  totalDays: number
  totalImages: number
  totalPages: number
  completedDays: number
  overallProgress: number
}

export interface BookSummary {
  book: Book
  days: LearningDay[]
  images: LearningImage[]
  progress: ReadingProgress | null
  document: BookDocument
  percent: number
  completedDays: number
  lastReadAt: string | null
  updatedAt: string
}

export interface BookFormValues {
  title: string
  description: string
  accent: BookAccent
  coverFile?: File | null
  removeCover?: boolean
}

export interface DayFormValues {
  dayNumber: number
  title: string
  description: string
}

export interface ExportBookRecord {
  book: Omit<Book, 'cover'> & {
    cover: (Omit<BookCover, 'originalKey' | 'displayKey' | 'thumbnailKey'> & {
      file: string
    }) | null
  }
  days: LearningDay[]
  images: (Omit<LearningImage, 'originalKey' | 'displayKey' | 'thumbnailKey'> & {
    file: string
  })[]
  progress: ReadingProgress | null
  bookmarks: Bookmark[]
}

export interface BackupManifest {
  format: 'visual-learning-book'
  version: 1
  scope: 'book' | 'all'
  exportedAt: string
  app: 'Visual Learning Book'
  books: ExportBookRecord[]
}

export interface ImportSummary {
  books: number
  days: number
  images: number
  bookmarks: number
}

export interface UploadCandidate {
  id: string
  file: File
  previewUrl: string
  width: number | null
  height: number | null
  error?: string
}

export interface PreparedImageAsset {
  fileName: string
  mimeType: string
  size: number
  width: number
  height: number
  original: Blob
  display: Blob
  thumbnail: Blob
}
