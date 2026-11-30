import { describe, expect, it } from 'vitest'

import { createSidebarShortcutId, type SidebarShortcutItem } from '@shared/data/preference/preferenceTypes'

import {
  addSidebarShortcut,
  createSidebarShortcutTarget,
  SIDEBAR_APPS,
  getSidebarDefaultLandingUrl,
  getOrderedLaunchpadApps,
  getSidebarShortcutResourceIds,
  getVisibleSidebarShortcutItems,
  normalizeSidebarShortcutItems,
  removeSidebarShortcut,
  reorderSidebarShortcuts
} from '../sidebar'

const shortcut = (providerId: string, resourceId: string, activationId?: string): SidebarShortcutItem => {
  const target = createSidebarShortcutTarget(providerId, resourceId, activationId)
  return { type: 'shortcut', id: createSidebarShortcutId(target), target }
}

describe('sidebar shortcut storage transforms', () => {
  it('exposes local productivity apps and their shortcut kinds', () => {
    expect(SIDEBAR_APPS.map((app) => app.id)).toEqual([
      'assistants',
      'scheduled_tasks',
      'translate',
      'knowledge',
      'files',
      'notes'
    ])

    const visible = normalizeSidebarShortcutItems([
      shortcut('core.app', 'agents'),
      shortcut('core.app', 'assistants'),
      shortcut('core.app', 'scheduled_tasks'),
      shortcut('core.mini-app', 'mini-1'),
      shortcut('core.agent', 'agent-1'),
      shortcut('core.agent-session', 'session-1'),
      shortcut('core.code-cli', 'cli-1'),
      shortcut('core.app', 'translate'),
      shortcut('core.app', 'knowledge'),
      shortcut('core.app', 'files'),
      shortcut('core.app', 'notes'),
      shortcut('core.assistant', 'assistant-1'),
      shortcut('core.topic', 'topic-1'),
      shortcut('core.knowledge-base', 'base-1'),
      shortcut('core.file-entry', 'file-1')
    ])
    expect(visible.map((item) => item.id)).toEqual([
      shortcut('core.app', 'assistants').id,
      shortcut('core.app', 'scheduled_tasks').id,
      shortcut('core.app', 'translate').id,
      shortcut('core.app', 'knowledge').id,
      shortcut('core.app', 'files').id,
      shortcut('core.app', 'notes').id,
      shortcut('core.assistant', 'assistant-1').id,
      shortcut('core.topic', 'topic-1').id,
      shortcut('core.knowledge-base', 'base-1').id,
      shortcut('core.file-entry', 'file-1').id
    ])
  })

  it('orders only the exposed apps and drops ids outside the whitelist', () => {
    expect(getOrderedLaunchpadApps(['files', 'paintings', 'translate', 'knowledge'])).toEqual([
      'files',
      'translate',
      'knowledge',
      'assistants',
      'scheduled_tasks',
      'notes'
    ])
    expect(getOrderedLaunchpadApps(['knowledge', 'mini_app'])).toEqual([
      'knowledge',
      'assistants',
      'scheduled_tasks',
      'translate',
      'files',
      'notes'
    ])
  })

  it('pins scheduled tasks directly below chat without moving existing shortcuts', () => {
    const topic = shortcut('core.topic', 'topic-1')
    const chat = shortcut('core.app', 'assistants')
    const tasks = shortcut('core.app', 'scheduled_tasks')
    const notes = shortcut('core.app', 'notes')

    expect(addSidebarShortcut([topic, chat, notes], tasks.target)).toEqual([topic, chat, tasks, notes])
    expect(addSidebarShortcut([notes, tasks, chat], tasks.target)).toEqual([notes, tasks, chat])
    expect(addSidebarShortcut([notes], tasks.target)).toEqual([notes, tasks])
  })

  it('appends a new allowed shortcut without dropping existing ones', () => {
    const chat = shortcut('core.app', 'assistants')
    const topic = shortcut('core.topic', 'topic-1')
    const knowledge = shortcut('core.knowledge-base', 'base-1')

    expect(addSidebarShortcut([chat, topic], knowledge.target)).toEqual([chat, topic, knowledge])
    expect(addSidebarShortcut([knowledge, chat], knowledge.target)).toEqual([knowledge, chat])
  })

  it('preserves prototype-named future items without treating them as legacy resource types', () => {
    const future = ['constructor', 'toString', '__proto__'].map((type) => ({ type, id: `future-${type}` }))
    expect(normalizeSidebarShortcutItems(future)).toEqual(future)
    expect(getVisibleSidebarShortcutItems(future)).toEqual([])
  })

  it('migrates allowed legacy leaves, deduplicates them, and preserves future top-level items', () => {
    const future = { type: 'group', id: 'future', children: ['x'] }
    const result = normalizeSidebarShortcutItems([
      { type: 'assistant', id: 'assistant-1', fallbackLabel: 'Researcher' },
      { type: 'assistant', id: 'assistant-1' },
      future,
      { type: 'shortcut', id: 'stale-id', target: shortcut('core.prompt', 'prompt-1').target }
    ])

    expect(result).toEqual([{ ...shortcut('core.assistant', 'assistant-1'), fallbackLabel: 'Researcher' }, future])
    expect(getVisibleSidebarShortcutItems(result)).not.toContain(future)
  })

  it('allows different activations for one resource but rejects an exact duplicate', () => {
    const reveal = createSidebarShortcutTarget('core.topic', 'topic-1')
    const insert = createSidebarShortcutTarget('core.topic', 'topic-1', 'insert')
    const result = addSidebarShortcut(addSidebarShortcut([], reveal), insert)

    expect(result.map((item) => item.id)).toEqual([createSidebarShortcutId(reveal), createSidebarShortcutId(insert)])
    expect(addSidebarShortcut(result, reveal)).toEqual(result)
  })

  it('drops hidden shortcuts while keeping file entries', () => {
    const fileEntry = shortcut('core.file-entry', 'file-1')
    const allowed = shortcut('core.topic', 'topic-1')

    expect(
      normalizeSidebarShortcutItems([
        shortcut('core.skill', 'skill-1'),
        shortcut('core.mcp-server', 'server-1'),
        shortcut('core.provider', 'provider-1'),
        shortcut('core.agent', 'agent-1'),
        shortcut('core.mini-app', 'mini-1'),
        fileEntry,
        allowed
      ])
    ).toEqual([fileEntry, allowed])
  })

  it('removes the last built-in app and preserves other resource and future slots', () => {
    const assistant = shortcut('core.app', 'assistants')
    const knowledge = shortcut('core.knowledge-base', 'base-1')
    const topic = shortcut('core.topic', 'topic-1')
    const future = { type: 'group', id: 'future' } as unknown as SidebarShortcutItem
    const stored = [future, assistant, topic, knowledge]

    expect(removeSidebarShortcut(stored, assistant.target)).toEqual([future, topic, knowledge])
    expect(reorderSidebarShortcuts(stored, [topic, assistant, knowledge])).toEqual([
      future,
      topic,
      assistant,
      knowledge
    ])
  })

  it('collects resource ids for one provider only', () => {
    const stored = [
      shortcut('core.topic', 'topic-1'),
      shortcut('core.knowledge-base', 'topic-2'),
      shortcut('core.topic', 'topic-3')
    ]

    expect(getSidebarShortcutResourceIds(stored, 'core.topic')).toEqual(new Set(['topic-1', 'topic-3']))
  })

  it('uses the first visible built-in app shortcut as the startup destination', () => {
    const stored = [
      shortcut('core.mini-app', 'mini-1'),
      shortcut('core.app', 'paintings'),
      shortcut('core.app', 'assistants')
    ]

    expect(getSidebarDefaultLandingUrl(stored, 'openai')).toBe('/app/chat')
    expect(getSidebarDefaultLandingUrl([shortcut('core.mini-app', 'mini-1')], 'openai')).toBe('')
  })
})
