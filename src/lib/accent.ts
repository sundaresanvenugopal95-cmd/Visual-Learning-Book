import type { BookAccent } from '@/models/types'

export interface AccentTheme {
  base: string
  deep: string
  highlight: string
  foil: string
  text: string
  soft: string
}

export const ACCENT_THEMES: Record<BookAccent, AccentTheme> = {
  clay: {
    base: '#7a3a27',
    deep: '#4b2016',
    highlight: '#a95a3e',
    foil: '#e6c08d',
    text: '#f8ebdb',
    soft: '#f1dfd2',
  },
  forest: {
    base: '#3b5138',
    deep: '#243222',
    highlight: '#5a7454',
    foil: '#d8c797',
    text: '#f1f0e4',
    soft: '#e2e6d9',
  },
  navy: {
    base: '#2d4054',
    deep: '#192633',
    highlight: '#486078',
    foil: '#d5bd8b',
    text: '#eef0f2',
    soft: '#dde3e8',
  },
  plum: {
    base: '#55304b',
    deep: '#321a2b',
    highlight: '#74465f',
    foil: '#e1bd99',
    text: '#f4e9f0',
    soft: '#eadde5',
  },
}
