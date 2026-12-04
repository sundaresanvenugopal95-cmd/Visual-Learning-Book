import { assetStore } from '.'

const urlCache = new Map<string, string>()
const inflight = new Map<string, Promise<string | null>>()

export async function resolveAssetUrl(key: string): Promise<string | null> {
  const cached = urlCache.get(key)
  if (cached) return cached
  const existing = inflight.get(key)
  if (existing) return existing

  const promise = (async () => {
    try {
      const blob = await assetStore.read(key)
      if (!blob) return null
      const url = URL.createObjectURL(blob)
      urlCache.set(key, url)
      return url
    } catch {
      return null
    } finally {
      inflight.delete(key)
    }
  })()

  inflight.set(key, promise)
  return promise
}

export function clearAssetUrlCache(): void {
  for (const url of urlCache.values()) URL.revokeObjectURL(url)
  urlCache.clear()
}
