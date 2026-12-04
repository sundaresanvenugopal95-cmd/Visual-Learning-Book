import { Directory, Filesystem } from '@capacitor/filesystem'
import { base64ToBlob, blobToBase64, mimeForExtension } from '@/lib/image'
import type { AssetStore } from './types'

const ROOT = 'vlb/assets'

function extensionOf(key: string): string {
  const lastSegment = key.split('/').pop() ?? ''
  const dot = lastSegment.lastIndexOf('.')
  return dot >= 0 ? lastSegment.slice(dot + 1) : ''
}

export class NativeAssetStore implements AssetStore {
  readonly kind = 'filesystem' as const

  private pathFor(key: string): string {
    return `${ROOT}/${key}`
  }

  async write(key: string, blob: Blob): Promise<void> {
    const data = await blobToBase64(blob)
    await Filesystem.writeFile({
      path: this.pathFor(key),
      data,
      directory: Directory.Data,
      recursive: true,
    })
  }

  async read(key: string): Promise<Blob | null> {
    try {
      const result = await Filesystem.readFile({
        path: this.pathFor(key),
        directory: Directory.Data,
      })
      if (typeof result.data !== 'string') return null
      return base64ToBlob(result.data, mimeForExtension(extensionOf(key)))
    } catch {
      return null
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await Filesystem.deleteFile({
        path: this.pathFor(key),
        directory: Directory.Data,
      })
    } catch {
      // The file may already be gone.
    }
  }

  async deleteMany(keys: string[]): Promise<void> {
    await Promise.all(keys.map((key) => this.delete(key)))
  }

  async exists(key: string): Promise<boolean> {
    try {
      await Filesystem.stat({
        path: this.pathFor(key),
        directory: Directory.Data,
      })
      return true
    } catch {
      return false
    }
  }
}
