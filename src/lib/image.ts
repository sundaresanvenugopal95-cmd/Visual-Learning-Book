import {
  DISPLAY_IMAGE_MAX_EDGE,
  IMAGE_EXTENSIONS,
  MAX_IMAGE_BYTES,
  SUPPORTED_IMAGE_TYPES,
  THUMBNAIL_IMAGE_MAX_EDGE,
  type SupportedImageMime,
} from './constants'
import type { PreparedImageAsset } from '@/models/types'

interface Dimensions {
  width: number
  height: number
}

export function detectImageMime(buffer: ArrayBuffer): SupportedImageMime | null {
  const bytes = new Uint8Array(buffer)
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png'
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg'
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp'
  }
  return null
}

export function extensionForMime(mime: string): string {
  if (mime === 'image/png') return 'png'
  if (mime === 'image/jpeg') return 'jpg'
  if (mime === 'image/webp') return 'webp'
  return 'bin'
}

export function mimeForExtension(extension: string): string {
  const normalized = extension.toLowerCase()
  if (normalized === 'png') return 'image/png'
  if (normalized === 'jpg' || normalized === 'jpeg') return 'image/jpeg'
  if (normalized === 'webp') return 'image/webp'
  return 'application/octet-stream'
}

export function isSupportedImageMime(mime: string): mime is SupportedImageMime {
  return (SUPPORTED_IMAGE_TYPES as readonly string[]).includes(mime)
}

export async function inspectImageFile(file: File): Promise<{
  mimeType: SupportedImageMime
  width: number
  height: number
}> {
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error(`This image is larger than ${Math.round(MAX_IMAGE_BYTES / 1024 / 1024)} MB.`)
  }
  if (file.size === 0) {
    throw new Error('This file is empty.')
  }

  const header = await file.slice(0, 16).arrayBuffer()
  const mimeType = detectImageMime(header)
  if (!mimeType) {
    throw new Error('Only PNG, JPG, JPEG and WebP images are supported.')
  }

  const dimensions = await getImageDimensions(file)
  return { mimeType, ...dimensions }
}

export async function getImageDimensions(blob: Blob): Promise<Dimensions> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob)
      const dimensions = { width: bitmap.width, height: bitmap.height }
      bitmap.close()
      return dimensions
    } catch {
      // Fall through to an <img> based decoder.
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('The image could not be read.'))
    }
    image.src = url
  })
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  preferredType: 'image/webp' | 'image/png',
  quality: number,
): Promise<Blob> {
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, preferredType, quality)
  })
  if (blob) return blob
  const fallback = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/png')
  })
  if (!fallback) throw new Error('Could not prepare this image.')
  return fallback
}

function drawScaled(
  bitmap: ImageBitmap,
  maxEdge: number,
  quality: number,
): Promise<Blob> {
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not available in this browser.')
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, width, height)
  return canvasToBlob(canvas, 'image/webp', quality)
}

export async function prepareImageAsset(file: File): Promise<PreparedImageAsset> {
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error(`This image is larger than ${Math.round(MAX_IMAGE_BYTES / 1024 / 1024)} MB.`)
  }
  const buffer = await file.arrayBuffer()
  const mimeType = detectImageMime(buffer)
  if (!mimeType) {
    throw new Error('Only PNG, JPG, JPEG and WebP images are supported.')
  }

  const original = new Blob([buffer], { type: mimeType })
  const bitmap = await createImageBitmap(original)
  try {
    const dimensions = { width: bitmap.width, height: bitmap.height }
    const [display, thumbnail] = await Promise.all([
      drawScaled(bitmap, DISPLAY_IMAGE_MAX_EDGE, 0.92),
      drawScaled(bitmap, THUMBNAIL_IMAGE_MAX_EDGE, 0.82),
    ])
    return {
      fileName: file.name || `learning-image.${IMAGE_EXTENSIONS[mimeType]}`,
      mimeType,
      size: file.size,
      width: dimensions.width,
      height: dimensions.height,
      original,
      display,
      thumbnail,
    }
  } finally {
    bitmap.close()
  }
}

export async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result ?? '')
      resolve(result.slice(result.indexOf(',') + 1))
    }
    reader.onerror = () => reject(reader.error ?? new Error('Could not read file.'))
    reader.readAsDataURL(blob)
  })
}

export function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return new Blob([bytes], { type: mimeType })
}

export interface ImagePalette {
  /** Soft page fill, the dominant surface tone. */
  base: string
  /** Slightly cooler/deeper mid tone for the gradient. */
  mid: string
  /** Deepest tone used at the page edge. */
  deep: string
  /** Near-white highlight used for the ambient corner glow. */
  glow: string
  /** Saturated version of the image colour, for outer ambient light. */
  accent: string
  /** `r, g, b` triplet for building rgba() glows. */
  accentRgb: string
}

interface Hsl {
  h: number
  s: number
  l: number
}

const paletteCache = new Map<string, ImagePalette | null>()
const paletteInflight = new Map<string, Promise<ImagePalette | null>>()

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function rgbToHsl(r: number, g: number, b: number): Hsl {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  const delta = max - min
  if (delta === 0) return { h: 0, s: 0, l }
  const s = delta / (1 - Math.abs(2 * l - 1))
  let h: number
  if (max === rn) h = ((gn - bn) / delta) % 6
  else if (max === gn) h = (bn - rn) / delta + 2
  else h = (rn - gn) / delta + 4
  h *= 60
  if (h < 0) h += 360
  return { h, s, l }
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const hp = (((h % 360) + 360) % 360) / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  let r = 0
  let g = 0
  let b = 0
  if (hp < 1) [r, g, b] = [c, x, 0]
  else if (hp < 2) [r, g, b] = [x, c, 0]
  else if (hp < 3) [r, g, b] = [0, c, x]
  else if (hp < 4) [r, g, b] = [0, x, c]
  else if (hp < 5) [r, g, b] = [x, 0, c]
  else [r, g, b] = [c, 0, x]
  const m = l - c / 2
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ]
}

function rgbString([r, g, b]: [number, number, number]): string {
  return `rgb(${r}, ${g}, ${b})`
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Image load failed'))
    image.src = source
  })
}

/**
 * Samples an image and derives a small, music-player-style palette from it.
 *
 * Colourful pixels are weighted more heavily than neutral ones so screenshots
 * with white backgrounds still yield a recognisable tint instead of plain grey.
 * Results are cached by source URL, which is already stable via the asset cache.
 */
export async function getImagePalette(source: string): Promise<ImagePalette | null> {
  if (paletteCache.has(source)) return paletteCache.get(source) ?? null
  const existing = paletteInflight.get(source)
  if (existing) return existing

  const promise = (async (): Promise<ImagePalette | null> => {
    try {
      const img = await loadImage(source)
      const canvas = document.createElement('canvas')
      const size = 32
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return null
      ctx.drawImage(img, 0, 0, size, size)
      const { data } = ctx.getImageData(0, 0, size, size)

      let wr = 0
      let wg = 0
      let wb = 0
      let weightSum = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 96) continue
        const r = data[i]
        const g = data[i + 1]
        const b = data[i + 2]
        const max = Math.max(r, g, b)
        const min = Math.min(r, g, b)
        const saturation = max === 0 ? 0 : (max - min) / max
        // Neutral pixels still count, but colour drives the result.
        const weight = 0.18 + saturation * 0.82
        wr += r * weight
        wg += g * weight
        wb += b * weight
        weightSum += weight
      }
      if (weightSum === 0) return null

      const hsl = rgbToHsl(wr / weightSum, wg / weightSum, wb / weightSum)
      // Grayscale images stay neutral; anything with a hue gets gently boosted.
      const chroma =
        hsl.s < 0.04 ? 0 : clamp(hsl.s * 1.4, 0.38, 0.85)
      const accent = hslToRgb(hsl.h, chroma, clamp(hsl.l, 0.46, 0.56))
      const palette: ImagePalette = {
        base: rgbString(hslToRgb(hsl.h, chroma * 0.6, 0.9)),
        mid: rgbString(hslToRgb(hsl.h, chroma * 0.7, 0.84)),
        deep: rgbString(hslToRgb(hsl.h, chroma * 0.82, 0.76)),
        glow: rgbString(hslToRgb(hsl.h, chroma * 0.5, 0.97)),
        accent: rgbString(accent),
        accentRgb: `${accent[0]}, ${accent[1]}, ${accent[2]}`,
      }
      paletteCache.set(source, palette)
      return palette
    } catch {
      paletteCache.set(source, null)
      return null
    } finally {
      paletteInflight.delete(source)
    }
  })()

  paletteInflight.set(source, promise)
  return promise
}
