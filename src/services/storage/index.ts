import { isNativePlatform } from '@/lib/platform'
import { NativeAssetStore } from './nativeAssetStore'
import { WebAssetStore } from './webAssetStore'
import type { AssetStore } from './types'

export const assetStore: AssetStore = isNativePlatform()
  ? new NativeAssetStore()
  : new WebAssetStore()

export type { AssetStore }
