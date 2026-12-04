import { isNativePlatform } from '@/lib/platform'
import { importArchive, type ImportProgress } from './backup'
import { db } from './db'

const SEED_PATH = 'seed/library.zip'
const SEED_FLAG = 'vlb.seed.v1'

export interface SeedOptions {
  onProgress?: (progress: ImportProgress) => void
}

/**
 * Imports the library that was packaged into the Android build, once per
 * install. The web build is skipped so the public site never seeds a visitor's
 * library.
 */
export async function seedLibraryOnce({ onProgress }: SeedOptions = {}): Promise<boolean> {
  if (!isNativePlatform()) return false
  if (localStorage.getItem(SEED_FLAG) === 'done') return false

  // If the reader already has books (for example after restoring a backup),
  // never add the packaged copy on top of them.
  if ((await db.books.count()) > 0) {
    localStorage.setItem(SEED_FLAG, 'done')
    return false
  }

  const response = await fetch(`${import.meta.env.BASE_URL}${SEED_PATH}`, { cache: 'no-store' })
  if (!response.ok) {
    // Builds without a packaged library simply start empty.
    return false
  }

  const blob = await response.blob()
  if (blob.size === 0) return false

  const file = new File([blob], 'visual-learning-book-seed.zip', { type: 'application/zip' })
  await importArchive(file, onProgress)
  localStorage.setItem(SEED_FLAG, 'done')
  return true
}
