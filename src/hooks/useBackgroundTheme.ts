import { useEffect } from 'react'
import { getBackgroundSelection, type BackgroundSelection } from '@/services/preferences'
import { getBackgroundTheme } from '@/lib/backgrounds'

function applySelectionToDocument(selection: BackgroundSelection): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const ui = getBackgroundTheme(selection.ui)
  const pages = getBackgroundTheme(selection.pages)

  root.style.setProperty('--app-bg', ui.app)
  root.style.setProperty('--app-2', ui.appLight)
  root.style.setProperty('--app-3', ui.app)
  root.style.setProperty('--app-4', ui.appDeep)
  root.style.setProperty('--app-glow-1', ui.appLight)
  root.style.setProperty('--app-glow-2', ui.app)
  root.style.setProperty('--app-ink', ui.appInk)
  root.style.setProperty('--page-bg', pages.pages)
  root.style.setProperty('--page-glow-1', pages.pages)
  root.style.setProperty('--page-glow-2', pages.pages)
  root.style.setProperty('--page-glow-3', pages.pages)
  root.style.setProperty('--page-gutter', 'rgba(80, 58, 31, 0.08)')
}

export function useBackgroundTheme(): { selection: BackgroundSelection } {
  const { ui, pages } = getBackgroundSelection()

  useEffect(() => {
    applySelectionToDocument({ ui, pages })
  }, [ui, pages])

  const selection: BackgroundSelection = { ui, pages }

  return { selection }
}
