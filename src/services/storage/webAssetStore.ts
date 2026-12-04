import { db } from '../db'
import type { AssetStore } from './types'

export class WebAssetStore implements AssetStore {
  readonly kind = 'indexeddb' as const

  async write(key: string, blob: Blob): Promise<void> {
    await db.assets.put({ key, blob })
  }

  async read(key: string): Promise<Blob | null> {
    return (await db.assets.get(key))?.blob ?? null
  }

  async delete(key: string): Promise<void> {
    await db.assets.delete(key)
  }

  async deleteMany(keys: string[]): Promise<void> {
    if (keys.length === 0) return
    await db.assets.bulkDelete(keys)
  }

  async exists(key: string): Promise<boolean> {
    return (await db.assets.where('key').equals(key).count()) > 0
  }
}
