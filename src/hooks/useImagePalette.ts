import { useEffect, useState } from 'react'
import { useAssetUrl } from '@/hooks/useAssetUrl'
import { getImagePalette, type ImagePalette } from '@/lib/image'

interface PaletteEntry {
  url: string
  palette: ImagePalette | null
}

/**
 * Resolves an asset key and derives the ambient palette from that image.
 * Pass the thumbnail key when available so extraction stays cheap.
 */
export function useImagePalette(key: string | null | undefined): ImagePalette | null {
  const { url } = useAssetUrl(key)
  const [entry, setEntry] = useState<PaletteEntry | null>(null)

  useEffect(() => {
    if (!url) return
    let cancelled = false
    void getImagePalette(url).then((next) => {
      if (!cancelled) setEntry({ url, palette: next })
    })
    return () => {
      cancelled = true
    }
  }, [url])

  // Never show the previous page's tint while a new image is being sampled.
  return entry && entry.url === url ? entry.palette : null
}
