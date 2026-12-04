import { Field, Select } from '@/components/ui/Field'
import { useBackgroundTheme } from '@/hooks/useBackgroundTheme'
import { setBackgroundSelection } from '@/services/preferences'
import { BACKGROUND_THEMES, type BackgroundThemeId } from '@/lib/backgrounds'
import type { BackgroundSelection } from '@/services/preferences'
import { cn } from '@/lib/cn'

export function BackgroundThemePicker({ className }: { className?: string }) {
  const { selection } = useBackgroundTheme()

  const update = (patch: Partial<BackgroundSelection>) => {
    setBackgroundSelection({ ...selection, ...patch })
  }

  return (
    <div className={cn('grid gap-4 sm:grid-cols-2', className)}>
      <Field label="App background" htmlFor="background-theme-ui">
        <Select
          id="background-theme-ui"
          value={selection.ui}
          onChange={(event) => update({ ui: event.target.value as BackgroundThemeId })}
        >
          {BACKGROUND_THEMES.map((theme) => (
            <option key={theme.id} value={theme.id}>
              {theme.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Reader base" hint="covers" htmlFor="background-theme-pages">
        <Select
          id="background-theme-pages"
          value={selection.pages}
          onChange={(event) => update({ pages: event.target.value as BackgroundThemeId })}
        >
          {BACKGROUND_THEMES.map((theme) => (
            <option key={theme.id} value={theme.id}>
              {theme.name}
            </option>
          ))}
        </Select>
      </Field>
      <p className="font-sans text-[11px] leading-relaxed text-ink-faint sm:col-span-2">
        Image pages sample their own picture and tint the page to match. This base theme is used for
        covers and while a page loads.
      </p>
    </div>
  )
}
