/**
 * Regression tests for PresetProviderSeeder.run — insert-only behavior.
 *
 * Regression: An earlier implementation called db.insert() unconditionally and
 * used onConflictDoUpdate, overwriting user customizations (renamed providers,
 * custom API keys, etc.) on every app start. The fix filters out already-present
 * provider IDs and only inserts genuinely new rows.
 *
 * Fork behavior: only LM Studio is seeded; other registry providers remain in
 * the catalog for capability lookup but never become user providers.
 */

import { setupTestDatabase } from '@test-helpers/db'
import { describe, expect, it, vi } from 'vitest'

import { RegistryLoader } from '@cherrystudio/provider-registry/node'
import { appStateTable } from '@data/db/schemas/appState'
import { userProviderTable } from '@data/db/schemas/userProvider'
import { PresetProviderSeeder } from '@data/db/seeding/seeders/presetProviderSeeder'
import { SeedRunner } from '@data/db/seeding/SeedRunner'
import { generateOrderKeyBetween } from '@data/services/utils/orderKey'

// Fake registry providers — LM Studio plus other providers that must be skipped.
vi.mock('@cherrystudio/provider-registry/node', () => {
  class RegistryLoader {
    loadProviders() {
      return [
        { id: 'lmstudio', name: 'LM Studio', endpointConfigs: {}, defaultChatEndpoint: null },
        { id: 'openai', name: 'OpenAI', endpointConfigs: {}, defaultChatEndpoint: null },
        { id: 'anthropic', name: 'Anthropic', endpointConfigs: {}, defaultChatEndpoint: null }
      ]
    }
    getProvidersVersion() {
      return 'test-version'
    }
    loadModels() {
      return []
    }
    loadProviderModels() {
      return []
    }
  }
  return { RegistryLoader }
})

describe('PresetProviderSeeder.run — insert-only behavior', () => {
  const dbh = setupTestDatabase()

  it('seeds only LM Studio, and only user-editable auth scaffolding', async () => {
    const seed = new PresetProviderSeeder()
    seed.run(dbh.db)

    const rows = await dbh.db.select().from(userProviderTable)
    expect(rows.map((row) => row.providerId)).toEqual(['lmstudio'])

    const [lmstudio] = rows
    // Delta rows: defaultChatEndpoint/endpointConfigs are NOT seeded — they
    // resolve from the registry at read time (#17096). Only the
    // user-editable auth shell is materialized.
    expect(lmstudio.defaultChatEndpoint).toBeNull()
    expect(lmstudio.endpointConfigs).toBeNull()
    expect(lmstudio.authConfig).toBeNull()
  })

  it('should NOT re-insert LM Studio when it already exists in DB', async () => {
    await dbh.db
      .insert(userProviderTable)
      .values({ providerId: 'lmstudio', name: 'User-renamed LM Studio', orderKey: generateOrderKeyBetween(null, null) })

    const seed = new PresetProviderSeeder()
    seed.run(dbh.db)

    const rows = await dbh.db.select().from(userProviderTable)
    const lmstudio = rows.find((row) => row.providerId === 'lmstudio')
    // User customization must be preserved
    expect(lmstudio?.name).toBe('User-renamed LM Studio')
    expect(rows).toHaveLength(1)
  })

  it('repairs a legacy provider order key before appending preset providers', async () => {
    await dbh.db.insert(userProviderTable).values([
      { providerId: 'existing', name: 'Existing', orderKey: generateOrderKeyBetween(null, null) },
      { providerId: 'legacy-b', name: 'Legacy B', orderKey: 'zz' },
      { providerId: 'legacy-a', name: 'Legacy A', orderKey: 'zz' }
    ])

    await dbh.db.insert(appStateTable).values({
      key: 'seed:presetProvider',
      value: { version: 'test-version' }
    })

    const seed = new PresetProviderSeeder()
    new SeedRunner(dbh.db).runAll([seed])

    const rows = await dbh.db.select().from(userProviderTable)
    expect(rows.map((row) => row.providerId)).toContain('lmstudio')
    expect(rows.map((row) => row.providerId)).not.toContain('openai')
    const legacyRows = rows.filter((row) => row.providerId.startsWith('legacy-'))
    expect(legacyRows).toHaveLength(2)
    expect([...legacyRows].sort((a, b) => a.providerId.localeCompare(b.providerId)).map((row) => row.name)).toEqual([
      'Legacy A',
      'Legacy B'
    ])
    for (const legacy of legacyRows) {
      expect(legacy.orderKey).not.toBe('zz')
      expect(() => generateOrderKeyBetween(legacy.orderKey, null)).not.toThrow()
    }

    const ordered = [...rows].sort((a, b) => a.orderKey.localeCompare(b.orderKey))
    expect(ordered.map((row) => row.providerId).slice(0, 3)).toEqual(['existing', 'legacy-a', 'legacy-b'])
  })

  it('repairs legacy provider order keys even when the registry is empty', async () => {
    await dbh.db.insert(userProviderTable).values({ providerId: 'legacy', name: 'Legacy', orderKey: 'zz' })
    vi.spyOn(RegistryLoader.prototype, 'loadProviders').mockReturnValueOnce([])

    const seed = new PresetProviderSeeder()
    new SeedRunner(dbh.db).runAll([seed])

    const [legacy] = await dbh.db.select().from(userProviderTable)
    expect(legacy.orderKey).not.toBe('zz')
    expect(() => generateOrderKeyBetween(legacy.orderKey, null)).not.toThrow()
  })

  it('never seeds endpointConfigs — registry connection config resolves at read time', async () => {
    const seed = new PresetProviderSeeder()
    seed.run(dbh.db)

    const rows = await dbh.db.select().from(userProviderTable)
    // No row freezes a registry connection snapshot (#17096).
    expect(rows.every((row) => row.endpointConfigs === null)).toBe(true)
  })

  it('should not insert anything when LM Studio already exists', async () => {
    await dbh.db.insert(userProviderTable).values({
      providerId: 'lmstudio',
      name: 'LM Studio',
      orderKey: generateOrderKeyBetween(null, null)
    })
    const before = await dbh.db.select().from(userProviderTable)

    const seed = new PresetProviderSeeder()
    seed.run(dbh.db)

    const after = await dbh.db.select().from(userProviderTable)
    expect(after).toHaveLength(before.length)
  })
})
