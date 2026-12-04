import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const out = path.resolve('.tmp-test-images')
await mkdir(out, { recursive: true })

const page = ({ number, title, subtitle, code, accent }) => `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1600" viewBox="0 0 1200 1600">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#fffdf7"/><stop offset="1" stop-color="#f4ead8"/>
    </linearGradient>
    <linearGradient id="hero" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="${accent}"/><stop offset="1" stop-color="#5c291f"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="1600" fill="url(#bg)"/>
  <rect width="1200" height="440" fill="url(#hero)"/>
  <circle cx="1010" cy="90" r="180" fill="#ffffff" opacity=".08"/>
  <text x="88" y="150" font-family="Helvetica, Arial" font-size="30" font-weight="700" letter-spacing="8" fill="#f2d8ab">VISUAL LEARNING BOOK</text>
  <text x="88" y="285" font-family="Georgia, serif" font-size="92" fill="#fffaf2">${title}</text>
  <text x="88" y="365" font-family="Helvetica, Arial" font-size="34" fill="#f8e9d6" opacity=".82">${subtitle}</text>
  <text x="1050" y="160" font-family="Georgia, serif" font-size="120" fill="#f2d8ab" opacity=".6" text-anchor="end">${number}</text>
  <rect x="88" y="540" width="1024" height="700" rx="28" fill="#2a241d"/>
  <circle cx="132" cy="586" r="9" fill="#cc7554"/>
  <circle cx="164" cy="586" r="9" fill="#e6c08d"/>
  <circle cx="196" cy="586" r="9" fill="#78956f"/>
  <text x="132" y="700" font-family="Menlo, monospace" font-size="34" fill="#f8f0e2">${code}</text>
  <rect x="88" y="1310" width="1024" height="2" fill="#7c3626" opacity=".15"/>
  <text x="88" y="1380" font-family="Helvetica, Arial" font-size="27" letter-spacing="5" fill="#8a7c69">DAY 01 · FUNDAMENTALS</text>
  <text x="1112" y="1380" font-family="Georgia, serif" font-size="36" font-style="italic" fill="#8a7c69" text-anchor="end">page ${number}</text>
  <text x="88" y="1480" font-family="Georgia, serif" font-size="32" font-style="italic" fill="#4d453a">${subtitle}</text>
</svg>`

const pages = [
  {
    file: 'variables.png',
    type: 'png',
    args: {
      number: '01',
      title: 'Variables',
      subtitle: 'Names for the values you care about',
      code: 'const name = "Ada";\nlet count = 0;\n\ncount += 1;\nconsole.log(name, count);',
      accent: '#9a452e',
    },
  },
  {
    file: 'types.jpg',
    type: 'jpeg',
    args: {
      number: '02',
      title: 'Types',
      subtitle: 'A value knows what kind of thing it is',
      code: 'typeof "hello"   // "string"\ntypeof 42        // "number"\ntypeof true      // "boolean"\ntypeof undefined // "undefined"',
      accent: '#476143',
    },
  },
  {
    file: 'scope.webp',
    type: 'webp',
    args: {
      number: '03',
      title: 'Scope',
      subtitle: 'Where a binding can be seen',
      code: 'function outer() {\n  const message = "hello";\n\n  function inner() {\n    console.log(message);\n  }\n  return inner;\n}',
      accent: '#2d4054',
    },
  },
]

await Promise.all(
  pages.map(async ({ file, type, args }) => {
    const pipeline = sharp(Buffer.from(page(args)))
    const target = path.join(out, file)
    if (type === 'jpeg') await pipeline.jpeg({ quality: 90 }).toFile(target)
    else if (type === 'webp') await pipeline.webp({ quality: 90 }).toFile(target)
    else await pipeline.png({ compressionLevel: 8 }).toFile(target)
  }),
)

console.log('Created test images in', out)
