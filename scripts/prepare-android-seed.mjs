import { access, copyFile, mkdir } from 'node:fs/promises'
import path from 'node:path'

const source = path.resolve('seed/library.zip')
const target = path.resolve('dist/seed/library.zip')

try {
  await access(source)
} catch {
  console.log('No seed/library.zip found; building an APK with an empty library.')
  process.exit(0)
}

await mkdir(path.dirname(target), { recursive: true })
await copyFile(source, target)
const { size } = await import('node:fs/promises').then((fs) => fs.stat(target))
console.log(`Copied preloaded library to dist/seed/library.zip (${(size / 1048576).toFixed(1)} MB).`)
