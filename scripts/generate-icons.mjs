import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { maskableIcon, roundIcon, standardIcon } from './icon-art.mjs'

const outDir = path.resolve('public/icons')
const standard = standardIcon()

await mkdir(outDir, { recursive: true })
await writeFile(path.join(outDir, 'icon.svg'), standard)
await writeFile(path.join(outDir, 'icon-maskable.svg'), maskableIcon())
await writeFile(path.join(outDir, 'icon-round.svg'), roundIcon())

const render = (source, size, file) =>
  sharp(Buffer.from(source)).resize(size, size).png({ compressionLevel: 9 }).toFile(path.join(outDir, file))

await Promise.all([
  render(standard, 192, 'icon-192.png'),
  render(standard, 512, 'icon-512.png'),
  render(maskableIcon(), 512, 'icon-maskable-512.png'),
  render(roundIcon(), 512, 'icon-round-512.png'),
  render(standard, 180, 'apple-touch-icon.png'),
  render(standard, 32, 'favicon-32.png'),
])

console.log('Generated app icons in public/icons')
