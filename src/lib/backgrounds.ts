export type BackgroundThemeId = 'paper' | 'navy'

export interface BackgroundTheme {
  id: BackgroundThemeId
  name: string
  /** App background (behind cards, headers, footer). */
  app: string
  /** App background, lighter tone used by the page gradient start. */
  appLight: string
  /** App background, deeper tone used by the page gradient end. */
  appDeep: string
  /** App text color, chosen for contrast against the app background. */
  appInk: string
  /** Reader page background (the paper-like surface inside the book). */
  pages: string
}

export const BACKGROUND_THEMES: BackgroundTheme[] = [
  {
    id: 'paper',
    name: 'Paper',
    app: '#f9f4ea',
    appLight: '#faf5eb',
    appDeep: '#f0e5d3',
    appInk: '#27221b',
    pages: '#f6eee0',
  },
  {
    id: 'navy',
    name: 'Navy',
    app: '#16233a',
    appLight: '#22304a',
    appDeep: '#101a29',
    appInk: '#f2ecdf',
    pages: '#d7e0ea',
  },
]

export const DEFAULT_BACKGROUND_THEME_ID: BackgroundThemeId = 'paper'

export function isBackgroundThemeId(value: unknown): value is BackgroundThemeId {
  return value === 'paper' || value === 'navy'
}

export function getBackgroundTheme(id: BackgroundThemeId): BackgroundTheme {
  const fallback = BACKGROUND_THEMES[0]
  return BACKGROUND_THEMES.find((theme) => theme.id === id) ?? fallback
}
