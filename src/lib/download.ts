import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { blobToBase64 } from './image'
import { isNativePlatform } from './platform'

export interface SaveResult {
  location: string
}

export async function saveBlob(blob: Blob, fileName: string): Promise<SaveResult> {
  if (!isNativePlatform()) {
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = fileName
    anchor.rel = 'noopener'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 15_000)
    return { location: 'Downloads' }
  }

  const base64 = await blobToBase64(blob)
  const documentsPath = `Visual Learning Book Exports/${fileName}`

  try {
    await Filesystem.writeFile({
      path: documentsPath,
      data: base64,
      directory: Directory.Documents,
      recursive: true,
    })
    const uri = await Filesystem.getUri({
      path: documentsPath,
      directory: Directory.Documents,
    })
    await shareFile(fileName, uri.uri)
    return { location: 'Documents/Visual Learning Book Exports' }
  } catch {
    // Android 11+ may deny direct writes to shared Documents. Keep a private
    // cache copy and let the share sheet choose the final destination.
    const cachePath = `exports/${fileName}`
    await Filesystem.writeFile({
      path: cachePath,
      data: base64,
      directory: Directory.Cache,
      recursive: true,
    })
    const uri = await Filesystem.getUri({
      path: cachePath,
      directory: Directory.Cache,
    })
    await shareFile(fileName, uri.uri)
    return { location: 'your device share sheet' }
  }
}

async function shareFile(fileName: string, uri: string): Promise<void> {
  try {
    await Share.share({
      title: fileName,
      text: 'Visual Learning Book backup',
      url: uri,
      dialogTitle: 'Save your backup',
    })
  } catch {
    // The file is safely written even if the share sheet was dismissed.
  }
}
