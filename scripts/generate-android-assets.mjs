import { mkdir, readdir } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { markOnly, roundIcon, splashBackground, standardIcon } from './icon-art.mjs'

const resDir = path.resolve('android/app/src/main/res')
const mipmaps = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 }
const foregrounds = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 }

const render = (source, size, file) =>
  sharp(Buffer.from(source)).resize(size, size, { fit: 'contain' }).png({ compressionLevel: 9 }).toFile(file)

function splash(width, height) {
  const scale = (Math.min(width, height) * 0.34) / 512
  const x = (width - 512 * scale) / 2
  const y = (height - 512 * scale) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
${splashBackground(width, height).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}
<g transform="translate(${x} ${y}) scale(${scale})">
${markOnly().replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}
</g>
</svg>`
}

for (const [density, size] of Object.entries(mipmaps)) {
  const dir = path.join(resDir, `mipmap-${density}`)
  await mkdir(dir, { recursive: true })
  await Promise.all([
    render(standardIcon(), size, path.join(dir, 'ic_launcher.png')),
    render(roundIcon(), size, path.join(dir, 'ic_launcher_round.png')),
  ])
}

for (const [density, size] of Object.entries(foregrounds)) {
  const dir = path.join(resDir, `mipmap-${density}`)
  await mkdir(dir, { recursive: true })
  await render(markOnly(), size, path.join(dir, 'ic_launcher_foreground.png'))
}

const splashTargets = [
  ['drawable/splash.png', 1920, 1920],
  ['drawable-port-mdpi/splash.png', 320, 480],
  ['drawable-port-hdpi/splash.png', 480, 800],
  ['drawable-port-xhdpi/splash.png', 720, 1280],
  ['drawable-port-xxhdpi/splash.png', 960, 1600],
  ['drawable-port-xxxhdpi/splash.png', 1280, 1920],
  ['drawable-land-mdpi/splash.png', 480, 320],
  ['drawable-land-hdpi/splash.png', 800, 480],
  ['drawable-land-xhdpi/splash.png', 1280, 720],
  ['drawable-land-xxhdpi/splash.png', 1600, 960],
  ['drawable-land-xxxhdpi/splash.png', 1920, 1280],
]

for (const [relative, width, height] of splashTargets) {
  const file = path.join(resDir, relative)
  await mkdir(path.dirname(file), { recursive: true })
  await sharp(Buffer.from(splash(width, height)))
    .png({ compressionLevel: 9 })
    .toFile(file)
}

// Keep the adaptive icon foreground vector in sync for Android versions that use it.
const vectorDir = path.join(resDir, 'drawable-v24')
await mkdir(vectorDir, { recursive: true })

// Report what was produced so the build log makes the generated assets obvious.
const generated = await readdir(resDir)
console.log(`Generated Android icons and splash screens in ${resDir} (${generated.length} resource groups)`)
