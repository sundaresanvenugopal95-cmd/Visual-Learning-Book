import type { BackgroundThemeId } from '@/lib/backgrounds'

export type ReaderMode = 'double' | 'single'

export interface BackgroundSelection {
  ui: BackgroundThemeId
  pages: BackgroundThemeId
}

const READER_MODE_PREFIX = 'vlb.reader-mode.'
const BACKGROUND_SELECTION_KEY = 'vlb.background-selection'

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Preferences are optional; the app still works without storage access.
  }
}

export function getReaderMode(bookId: string): ReaderMode {
  const stored = safeGet(`${READER_MODE_PREFIX}${bookId}`)
  if (stored === 'double' || stored === 'single') return stored
  if (typeof window !== 'undefined' && window.innerWidth < 860) return 'single'
  return 'double'
}

export function setReaderMode(bookId: string, mode: ReaderMode): void {
  safeSet(`${READER_MODE_PREFIX}${bookId}`, mode)
}

export function getBackgroundSelection(): BackgroundSelection {
  const stored = safeGet(BACKGROUND_SELECTION_KEY)
  let selection: BackgroundSelection = { ui: 'paper', pages: 'paper' }
  if (stored) {
    try {
      const parsed: unknown = JSON.parse(stored)
      if (parsed && typeof parsed === 'object') {
        const candidate = parsed as Partial<BackgroundSelection>
        if (typeof candidate.ui === 'string' || typeof candidate.pages === 'string') {
          selection = {
            ui: candidate.ui === 'navy' ? 'navy' : 'paper',
            pages: candidate.pages === 'navy' ? 'navy' : 'paper',
          }
        }
      } else if (stored === 'navy' || stored === 'paper') {
        selection = { ui: stored, pages: stored }
      }
    } catch {
      // Ignore malformed preference values and fall back to the default theme.
    }
  }
  return selection
}

export function setBackgroundSelection(selection: BackgroundSelection): void {
  safeSet(
    BACKGROUND_SELECTION_KEY,
    JSON.stringify({ ui: selection.ui, pages: selection.pages }),
  )
}
