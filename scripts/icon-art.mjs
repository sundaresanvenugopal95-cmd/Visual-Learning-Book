const BOOK_MARK = `
  <g>
    <ellipse cx="256" cy="420" rx="142" ry="22" fill="#3b2418" opacity=".16"/>
    <rect x="106" y="122" width="300" height="274" rx="30" fill="#5c291f"/>
    <rect x="116" y="112" width="280" height="272" rx="26" fill="url(#clay)"/>
    <path d="M256 176c-30-26-74-30-118-18v190c44-12 88-8 118 18V176Z" fill="url(#pageLeft)"/>
    <path d="M256 176c30-26 74-30 118-18v190c-44-12-88-8-118 18V176Z" fill="url(#pageRight)"/>
    <path d="M256 176v190" stroke="#d7c3a5" stroke-width="4" stroke-linecap="round"/>
    <path d="M170 196c20-6 42-5 60 4M170 238c20-6 42-5 60 4M170 280c20-6 42-5 60 4" stroke="#d8c6ab" stroke-width="5" stroke-linecap="round" opacity=".85"/>
    <path d="M342 196c-20-6-42-5-60 4M342 238c-20-6-42-5-60 4M342 280c-20-6-42-5-60 4" stroke="#d8c6ab" stroke-width="5" stroke-linecap="round" opacity=".85"/>
    <path d="M318 120h38v100l-19-18-19 18V120Z" fill="#e6c08d"/>
    <path d="M318 120h38v18h-38z" fill="#f2d8ab"/>
    <circle cx="256" cy="94" r="9" fill="#e6c08d"/>
    <path d="M214 94h-30M328 94h-30" stroke="#e6c08d" stroke-width="5" stroke-linecap="round" opacity=".7"/>
  </g>`

export const DEFS = `
  <defs>
    <linearGradient id="bg" x1="60" y1="20" x2="470" y2="500" gradientUnits="userSpaceOnUse">
      <stop stop-color="#fdfbf6"/>
      <stop offset=".55" stop-color="#f8f1e4"/>
      <stop offset="1" stop-color="#eddfc9"/>
    </linearGradient>
    <linearGradient id="clay" x1="140" y1="120" x2="390" y2="390" gradientUnits="userSpaceOnUse">
      <stop stop-color="#b4583a"/>
      <stop offset=".55" stop-color="#9a452e"/>
      <stop offset="1" stop-color="#7c3626"/>
    </linearGradient>
    <linearGradient id="pageLeft" x1="140" y1="160" x2="256" y2="370" gradientUnits="userSpaceOnUse">
      <stop stop-color="#fffdf8"/>
      <stop offset="1" stop-color="#f1e6d4"/>
    </linearGradient>
    <linearGradient id="pageRight" x1="372" y1="160" x2="256" y2="370" gradientUnits="userSpaceOnUse">
      <stop stop-color="#fffdf8"/>
      <stop offset="1" stop-color="#eadcc6"/>
    </linearGradient>
    <radialGradient id="glow" cx="0" cy="0" r="1" gradientTransform="translate(386 112) rotate(130) scale(250)" gradientUnits="userSpaceOnUse">
      <stop stop-color="#ffffff" stop-opacity=".75"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>`

function placedMark(scale, offset = 0) {
  const tx = 512 * (1 - scale) / 2 + offset
  const ty = 512 * (1 - scale) / 2 + offset
  return `<g transform="translate(${tx} ${ty}) scale(${scale})">${BOOK_MARK}</g>`
}

export function standardIcon() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
${DEFS}
<rect width="512" height="512" rx="116" fill="url(#bg)"/>
<rect x="24" y="24" width="464" height="464" rx="96" fill="none" stroke="#7c3626" stroke-opacity=".08" stroke-width="3"/>
<rect width="512" height="512" rx="116" fill="url(#glow)"/>
${placedMark(1)}
</svg>`
}

export function maskableIcon() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
${DEFS}
<rect width="512" height="512" fill="url(#bg)"/>
<rect width="512" height="512" fill="url(#glow)"/>
${placedMark(0.76)}
</svg>`
}

export function roundIcon() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
${DEFS}
<clipPath id="round"><circle cx="256" cy="256" r="256"/></clipPath>
<g clip-path="url(#round)">
  <rect width="512" height="512" fill="url(#bg)"/>
  <rect width="512" height="512" fill="url(#glow)"/>
  ${placedMark(0.82)}
  <circle cx="256" cy="256" r="247" fill="none" stroke="#7c3626" stroke-opacity=".08" stroke-width="3"/>
</g>
</svg>`
}

export function markOnly() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
${DEFS}
${placedMark(0.86)}
</svg>`
}

export function splashBackground(width, height) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <radialGradient id="warm" cx="18%" cy="8%" r="80%">
      <stop stop-color="#fdfbf6"/><stop offset="1" stop-color="#efe3d0"/>
    </radialGradient>
    <linearGradient id="wash" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#f8f1e4"/><stop offset="1" stop-color="#eee0c9"/>
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#wash)"/>
  <rect width="${width}" height="${height}" fill="url(#warm)" opacity=".8"/>
  <circle cx="${width * 0.82}" cy="${height * 0.12}" r="${width * 0.32}" fill="#e6c08d" opacity=".12"/>
  <circle cx="${width * 0.12}" cy="${height * 0.88}" r="${width * 0.26}" fill="#9a452e" opacity=".05"/>
</svg>`
}
