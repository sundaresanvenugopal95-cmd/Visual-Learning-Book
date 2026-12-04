export const APP_NAME = 'Visual Learning Book'
export const DB_NAME = 'visual-learning-book'
export const BACKUP_FORMAT = 'visual-learning-book'
export const BACKUP_VERSION = 1

export const SUPPORTED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
] as const

export type SupportedImageMime = (typeof SUPPORTED_IMAGE_TYPES)[number]

export const IMAGE_EXTENSIONS: Record<SupportedImageMime, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
}

export const MAX_IMAGE_BYTES = 60 * 1024 * 1024
export const WARN_IMAGE_BYTES = 20 * 1024 * 1024
export const DISPLAY_IMAGE_MAX_EDGE = 2000
export const THUMBNAIL_IMAGE_MAX_EDGE = 480
export const TOC_PAGE_SIZE = 20

export const ACCENT_LABELS = {
  clay: 'Terracotta',
  forest: 'Forest',
  navy: 'Navy',
  plum: 'Plum',
} as const
