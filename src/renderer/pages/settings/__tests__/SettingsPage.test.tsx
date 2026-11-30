import { MockUsePreferenceUtils } from '@test-mocks/renderer/usePreference'
import { fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type * as CherryUiModule from '@cherrystudio/ui'
import zhCN from '@renderer/i18n/locales/zh-cn.json'
import { ipcApi } from '@renderer/ipc'

import SettingsPage from '../SettingsPage'

const { isMacTransparentWindowMock, navigateMock, locationMock } = vi.hoisted(() => ({
  isMacTransparentWindowMock: vi.fn(),
  navigateMock: vi.fn(),
  locationMock: { pathname: '/settings/provider' }
}))

vi.mock('@renderer/ipc', () => ({ ipcApi: { request: vi.fn().mockResolvedValue(undefined) } }))

vi.mock('@cherrystudio/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof CherryUiModule>()),
  MenuDivider: () => <hr data-testid="menu-divider" />,
  MenuList: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PageHeader: ({ title, action }: { title: string; action?: ReactNode }) => (
    <header>
      {title}
      {action}
    </header>
  ),
  SearchInput: (props: {
    value: string
    placeholder?: string
    onChange: (e: { target: { value: string } }) => void
    onKeyDown?: (e: { key: string; preventDefault: () => void }) => void
  }) => (
    <input
      data-testid="settings-search-input"
      value={props.value}
      placeholder={props.placeholder}
      onChange={props.onChange}
      onKeyDown={props.onKeyDown}
    />
  )
}))

vi.mock('@renderer/hooks/useMacTransparentWindow', () => ({
  default: () => isMacTransparentWindowMock()
}))

vi.mock('@tanstack/react-router', () => ({
  Outlet: () => (
    <>
      <a href="https://open.cherryin.ai" target="_blank" rel="noreferrer">
        <span>Provider website</span>
      </a>
      <a href="#provider">Internal settings</a>
    </>
  ),
  useLocation: () => locationMock,
  useNavigate: () => navigateMock,
  useRouter: () => ({ history: { canGoBack: () => false, back: vi.fn() } }),
  useSearch: () => ({})
}))

vi.mock('react-i18next', () => ({
  initReactI18next: { type: '3rdParty', init: vi.fn() },
  useTranslation: () => ({
    t: (key: string) =>
      ({
        'settings.appearance.title': '外观',
        'settings.general.common.title': zhCN['settings.general.common.title'],
        'settings.menuGroups.capabilities': '工具',
        'settings.menuGroups.personal': '偏好',
        'settings.model': '默认模型',
        'settings.skills.title': '技能'
      })[key] ?? key
  })
}))

describe('SettingsPage', () => {
  beforeEach(() => {
    MockUsePreferenceUtils.resetMocks()
    isMacTransparentWindowMock.mockReturnValue(false)
    navigateMock.mockReset()
    locationMock.pathname = '/settings/provider'
    vi.mocked(ipcApi.request).mockClear()
  })

  it.each(['click', 'auxclick'])(
    'opens settings websites externally on %s even when internal browsing is enabled',
    (type) => {
      MockUsePreferenceUtils.setPreferenceValue('app.browser.open_links_in_browser', true)
      render(<SettingsPage />)
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: type === 'auxclick' ? 1 : 0 })
      fireEvent(screen.getByText('Provider website'), event)
      expect(event.defaultPrevented).toBe(true)
      expect(ipcApi.request).toHaveBeenCalledWith('system.shell.open_external_website', 'https://open.cherryin.ai/')
    }
  )

  it('leaves internal settings navigation and right-click menus alone', () => {
    render(<SettingsPage />)
    const internalClick = new MouseEvent('click', { bubbles: true, cancelable: true })
    fireEvent(screen.getByText('Internal settings'), internalClick)
    const rightClick = new MouseEvent('auxclick', { bubbles: true, cancelable: true, button: 2 })
    fireEvent(screen.getByText('Provider website'), rightClick)
    expect(internalClick.defaultPrevented).toBe(false)
    expect(rightClick.defaultPrevented).toBe(false)
    expect(ipcApi.request).not.toHaveBeenCalled()
  })

  it('mounts the full-width search field from the header icon only on demand', () => {
    render(<SettingsPage />)
    expect(screen.queryByTestId('settings-search-input')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'settings.search.placeholder' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'settings.search.placeholder' }))
    expect(screen.getByTestId('settings-search-input')).toBeInTheDocument()

    fireEvent.keyDown(screen.getByTestId('settings-search-input'), { key: 'Escape' })
    expect(screen.queryByTestId('settings-search-input')).not.toBeInTheDocument()
  })

  it('exposes only the five local settings destinations', () => {
    render(<SettingsPage />)

    for (const label of ['settings.provider.title', '默认模型', '技能', '通用', '外观']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
    }
    for (const label of [
      '设备互联',
      '频道',
      'MCP',
      '智能体服务',
      '语音',
      '环境依赖',
      '内置工具',
      '本地模型',
      'settings.profile.title',
      'apiGateway.title'
    ]) {
      expect(screen.queryByRole('button', { name: label })).not.toBeInTheDocument()
    }
  })

  it('navigates to the model, skills and appearance sections', () => {
    render(<SettingsPage />)

    fireEvent.click(screen.getByRole('button', { name: '默认模型' }))
    expect(navigateMock).toHaveBeenCalledWith({ to: '/settings/model' })
    fireEvent.click(screen.getByRole('button', { name: '技能' }))
    expect(navigateMock).toHaveBeenCalledWith({ to: '/settings/skills' })
    fireEvent.click(screen.getByRole('button', { name: '外观' }))
    expect(navigateMock).toHaveBeenCalledWith({ to: '/settings/appearance' })
  })

  it('keeps gateway, channels, device, agent and MCP routes out of the menu', () => {
    MockUsePreferenceUtils.setPreferenceValue('app.developer_mode.enabled', false)
    render(<SettingsPage />)

    for (const route of [
      '/settings/device-connections',
      '/settings/channels',
      '/settings/api-gateway',
      '/settings/local-agents',
      '/settings/mcp'
    ]) {
      expect(navigateMock).not.toHaveBeenCalledWith({ to: route })
    }
  })
})
