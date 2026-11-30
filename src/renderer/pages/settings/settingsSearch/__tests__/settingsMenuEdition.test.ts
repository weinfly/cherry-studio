import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => vi.unstubAllGlobals())

describe('settings menu edition', () => {
  it.each(['global', 'cn'])('hides account, gateway, agent, local model, channel, device and about entries in the %s edition', async (edition) => {
    vi.resetModules()
    vi.stubGlobal('__APP_EDITION__', edition)

    const { settingsMenu } = await import('@renderer/components/settingsMenu')

    for (const route of [
      '/settings/profile',
      '/settings/local-agents',
      '/settings/local-models',
      '/settings/api-gateway',
      '/settings/channels',
      '/settings/device-connections',
      '/settings/mcp',
      '/settings/about'
    ]) {
      expect(settingsMenu.some(({ route: menuRoute }) => menuRoute === route)).toBe(false)
    }
    expect(settingsMenu.map(({ route }) => route)).toEqual([
      '/settings/provider',
      '/settings/model',
      '/settings/skills',
      '/settings/prompts',
      '/settings/computer-use',
      '/settings/browser',
      '/settings/websearch',
      '/settings/file-processing',
      '/settings/ocr',
      '/settings/general',
      '/settings/appearance',
      '/settings/notifications',
      '/settings/voice',
      '/settings/data',
      '/settings/archive',
      '/settings/usage',
      '/settings/shortcut',
      '/settings/quick-assistant',
      '/settings/selection-assistant',
      '/settings/screenshot',
      '/settings/dependencies'
    ])
  })
})
