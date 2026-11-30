import { Cloud, Package, Palette, Settings2, ToolCase } from 'lucide-react'
import type { ReactNode } from 'react'
import { createElement } from 'react'

import { parseAppRouteUrl } from '@renderer/utils/appRouteUrl'
import { isSettingsPath } from '@shared/data/types/settingsPath'

/** Resolve the section label without changing the default settings tab title. */
export function getSettingsSectionTitleKey(url: string): string | undefined {
  if (!isSettingsPath(url)) return undefined
  const pathname = parseAppRouteUrl(url)?.pathname
  if (pathname === undefined) return undefined
  return (
    settingsMenu.find(({ route }) => pathname === route || pathname.startsWith(`${route}/`))?.titleKey ??
    (pathname === '/settings/search' ? 'common.search' : undefined)
  )
}
export interface SettingsMenuEntry {
  /** Settings section route; also the aggregation key for `.search.ts` leaves */
  route: string
  /** i18n key of the menu title — always searchable as the section baseline */
  titleKey: string
  icon: ReactNode
  /** Optional badge label i18n key rendered on the right of the menu item */
  badgeKey?: string
  /** Optional tooltip i18n key for the menu item's badge */
  badgeTooltipKey?: string
  /** Group title key (`settings.menuGroups.*`); omitted for the ungrouped head section */
  groupKey?: string
}

/** Kept for SettingsPage's built-in tools grouping; this fork has no such entries. */
export const BUILTIN_TOOLS_GROUP_KEY = 'settings.menuGroups.builtinTools'

/**
 * Offline fork: only local essentials are exposed. Built-in skills stay here —
 * they are bundled resources, not an internet service.
 */
export const settingsMenu: readonly SettingsMenuEntry[] = [
  { route: '/settings/provider', titleKey: 'settings.provider.title', icon: createElement(Cloud) },
  { route: '/settings/model', titleKey: 'settings.model', icon: createElement(Package) },
  {
    route: '/settings/skills',
    titleKey: 'settings.skills.title',
    icon: createElement(ToolCase),
    groupKey: 'settings.menuGroups.capabilities'
  },
  {
    route: '/settings/general',
    titleKey: 'settings.general.common.title',
    icon: createElement(Settings2),
    groupKey: 'settings.menuGroups.personal'
  },
  {
    route: '/settings/appearance',
    titleKey: 'settings.appearance.title',
    icon: createElement(Palette),
    groupKey: 'settings.menuGroups.personal'
  }
]
