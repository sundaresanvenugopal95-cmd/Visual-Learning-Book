import { extensionForMime } from '@/lib/image'
import type { PreparedImageAsset } from '@/models/types'
import { assetStore } from './storage'

export interface StoredAssetKeys {
  originalKey: string
  displayKey: string
  thumbnailKey: string
}

export async function writePreparedAssets(
  prefix: string,
  prepared: PreparedImageAsset,
): Promise<StoredAssetKeys> {
  const originalKey = `${prefix}/original.${extensionForMime(prepared.mimeType)}`
  const displayKey = `${prefix}/display.${extensionForMime(prepared.display.type)}`
  const thumbnailKey = `${prefix}/thumb.${extensionForMime(prepared.thumbnail.type)}`
  const saved: string[] = []

  try {
    await Promise.all([
      assetStore.write(originalKey, prepared.original).then(() => saved.push(originalKey)),
      assetStore.write(displayKey, prepared.display).then(() => saved.push(displayKey)),
      assetStore.write(thumbnailKey, prepared.thumbnail).then(() => saved.push(thumbnailKey)),
    ])
    return { originalKey, displayKey, thumbnailKey }
  } catch (error) {
    await assetStore.deleteMany(saved)
    throw error
  }
}

export async function writeOriginalAsset(
  prefix: string,
  blob: Blob,
  mimeType: string,
): Promise<string> {
  const key = `${prefix}/original.${extensionForMime(mimeType)}`
  await assetStore.write(key, blob)
  return key
}

export async function deleteAssetKeys(keys: Array<string | null | undefined>): Promise<void> {
  const unique = [...new Set(keys.filter((key): key is string => Boolean(key)))]
  if (unique.length === 0) return
  await assetStore.deleteMany(unique)
}
