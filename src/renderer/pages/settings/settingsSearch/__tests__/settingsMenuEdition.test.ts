import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => vi.unstubAllGlobals())

describe('settings menu edition', () => {
  it.each(['global', 'cn'])('hides account, gateway, channel and device entries in the %s edition', async (edition) => {
    vi.resetModules()
    vi.stubGlobal('__APP_EDITION__', edition)

    const { settingsMenu } = await import('@renderer/components/settingsMenu')

    for (const route of [
      '/settings/profile',
      '/settings/api-gateway',
      '/settings/channels',
      '/settings/device-connections',
      '/settings/mcp',
      '/settings/local-agents'
    ]) {
      expect(settingsMenu.some(({ route: menuRoute }) => menuRoute === route)).toBe(false)
    }
    expect(settingsMenu.map(({ route }) => route)).toEqual([
      '/settings/provider',
      '/settings/model',
      '/settings/skills',
      '/settings/general',
      '/settings/appearance'
    ])
  })
})
