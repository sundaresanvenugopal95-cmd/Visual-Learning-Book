import Dexie, { type Table } from 'dexie'
import type {
  Book,
  Bookmark,
  LearningDay,
  LearningImage,
  ReadingProgress,
} from '@/models/types'
import { DB_NAME } from '@/lib/constants'

export interface StoredAsset {
  key: string
  blob: Blob
}

export class VisualLearningDatabase extends Dexie {
  books!: Table<Book, string>
  days!: Table<LearningDay, string>
  images!: Table<LearningImage, string>
  bookmarks!: Table<Bookmark, string>
  progress!: Table<ReadingProgress, string>
  assets!: Table<StoredAsset, string>

  constructor() {
    super(DB_NAME)
    this.version(1).stores({
      books: 'id, title, createdAt, updatedAt',
      days: 'id, bookId, dayNumber, order, [bookId+order]',
      images: 'id, bookId, dayId, order, [dayId+order], createdAt',
      bookmarks: 'id, bookId, imageId, [bookId+imageId], createdAt',
      progress: 'bookId, lastReadAt',
      assets: 'key',
    })
  }
}

export const db = new VisualLearningDatabase()
