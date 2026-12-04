import type {
  Book,
  BookChapter,
  BookDocument,
  BookPage,
  LearningDay,
  LearningImage,
  ReadingProgress,
} from './types'

export function sortDays(days: LearningDay[]): LearningDay[] {
  return [...days].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order
    if (a.dayNumber !== b.dayNumber) return a.dayNumber - b.dayNumber
    return a.createdAt.localeCompare(b.createdAt)
  })
}

export function sortImages(images: LearningImage[]): LearningImage[] {
  return [...images].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order
    return a.createdAt.localeCompare(b.createdAt)
  })
}

export function buildBookDocument(
  book: Book,
  days: LearningDay[],
  images: LearningImage[],
): BookDocument {
  const orderedDays = sortDays(days)
  const imagesByDay = new Map<string, LearningImage[]>()

  for (const image of images) {
    const list = imagesByDay.get(image.dayId) ?? []
    list.push(image)
    imagesByDay.set(image.dayId, list)
  }

  const chapters: BookChapter[] = []
  const pages: BookPage[] = []
  let pageCursor = 1

  orderedDays.forEach((day, index) => {
    const dayImages = sortImages(imagesByDay.get(day.id) ?? [])
    const startPage = pageCursor

    dayImages.forEach((image) => {
      pages.push({
        number: pageCursor,
        image,
        day,
        chapterIndex: index,
      })
      pageCursor += 1
    })

    chapters.push({
      day,
      images: dayImages,
      startPage,
      endPage: pageCursor - 1,
      pageCount: dayImages.length,
      index,
    })
  })

  return {
    book,
    days: orderedDays,
    chapters,
    pages,
    totalPages: pages.length,
    totalDays: orderedDays.length,
  }
}

export function getChapterForPage(
  document: BookDocument,
  pageNumber: number,
): BookChapter | null {
  return (
    document.chapters.find(
      (chapter) =>
        chapter.pageCount > 0 &&
        pageNumber >= chapter.startPage &&
        pageNumber <= chapter.endPage,
    ) ?? null
  )
}

export function getPage(document: BookDocument, pageNumber: number): BookPage | null {
  return document.pages.find((page) => page.number === pageNumber) ?? null
}

export function getResumePage(
  document: BookDocument,
  progress: ReadingProgress | null | undefined,
): number {
  if (!progress) return 0
  if (document.totalPages === 0) return 0
  if (progress.imageId) {
    const byImage = document.pages.find((page) => page.image.id === progress.imageId)
    if (byImage) return byImage.number
  }
  if (progress.currentPage <= 0) return 0
  return Math.min(Math.max(1, progress.currentPage), document.totalPages)
}

export function getCompletedDays(
  document: BookDocument,
  progress: ReadingProgress | null | undefined,
): number {
  if (!progress || progress.currentPage <= 0) return 0
  return document.chapters.filter(
    (chapter) => chapter.pageCount > 0 && chapter.endPage <= progress.currentPage,
  ).length
}

export function getPreviousChapterStart(
  document: BookDocument,
  pageNumber: number,
): number | null {
  const chapters = document.chapters.filter((chapter) => chapter.pageCount > 0)
  const current = chapters.find(
    (chapter) => pageNumber >= chapter.startPage && pageNumber <= chapter.endPage,
  )
  if (current && pageNumber > current.startPage) return current.startPage
  const index = current
    ? chapters.indexOf(current)
    : chapters.findIndex((chapter) => chapter.startPage > pageNumber)
  const previous = index <= 0 ? chapters[0] : chapters[index - 1]
  return previous?.startPage ?? null
}

export function getNextChapterStart(
  document: BookDocument,
  pageNumber: number,
): number | null {
  const chapters = document.chapters.filter((chapter) => chapter.pageCount > 0)
  const current = chapters.find(
    (chapter) => pageNumber >= chapter.startPage && pageNumber <= chapter.endPage,
  )
  if (current && pageNumber < current.endPage) return current.endPage + 1
  const next = chapters.find((chapter) => chapter.startPage > pageNumber)
  return next?.startPage ?? null
}

export function findChapterByDayNumber(
  document: BookDocument,
  dayNumber: number,
): BookChapter | null {
  return document.chapters.find((chapter) => chapter.day.dayNumber === dayNumber) ?? null
}
