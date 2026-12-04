import { useEffect, useState } from 'react'
import { assetStore } from '@/services/storage'
import { resolveAssetUrl } from '@/services/storage/assetUrls'

interface AssetUrlState {
  url: string | null
  loading: boolean
  error: string | null
}

export function useAssetUrl(
  key: string | null | undefined,
  options: { cache?: boolean } = {},
): AssetUrlState {
  const cache = options.cache ?? true
  const [state, setState] = useState<AssetUrlState>({
    url: null,
    loading: Boolean(key),
    error: null,
  })

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null

    if (!key) {
      setState({ url: null, loading: false, error: null })
      return
    }

    setState({ url: null, loading: true, error: null })

    const load = async () => {
      try {
        if (cache) {
          const url = await resolveAssetUrl(key)
          if (cancelled) return
          setState({
            url,
            loading: false,
            error: url ? null : 'This image could not be loaded.',
          })
          return
        }

        const blob = await assetStore.read(key)
        if (cancelled) return
        if (!blob) {
          setState({ url: null, loading: false, error: 'This image could not be loaded.' })
          return
        }
        objectUrl = URL.createObjectURL(blob)
        setState({ url: objectUrl, loading: false, error: null })
      } catch {
        if (!cancelled) {
          setState({ url: null, loading: false, error: 'This image could not be loaded.' })
        }
      }
    }

    void load()

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [key, cache])

  return state
}
