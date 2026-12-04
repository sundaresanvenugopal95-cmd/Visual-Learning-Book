export interface AssetStore {
  readonly kind: 'indexeddb' | 'filesystem'
  write(key: string, blob: Blob): Promise<void>
  read(key: string): Promise<Blob | null>
  delete(key: string): Promise<void>
  deleteMany(keys: string[]): Promise<void>
  exists(key: string): Promise<boolean>
}
