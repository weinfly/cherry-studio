import { setupTestDatabase } from '@test-helpers/db'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

import { userModelTable } from '@data/db/schemas/userModel'
import { userProviderTable } from '@data/db/schemas/userProvider'
import { LmStudioModelsSeeder } from '@data/db/seeding/seeders/lmStudioModelsSeeder'
import { generateOrderKeyBetween } from '@data/services/utils/orderKey'

const EXPECTED_IDS = ['nothink1', 'think', 'translate', 'embed', 'reranker'].map(
  (id) => `lmstudio::${id}`
)

describe('LmStudioModelsSeeder', () => {
  const dbh = setupTestDatabase()

  it('seeds the five built-in models once and stays idempotent', () => {
    dbh.db
      .insert(userProviderTable)
      .values({ providerId: 'lmstudio', name: 'LM Studio', orderKey: generateOrderKeyBetween(null, null) })
      .run()
    dbh.db
      .insert(userModelTable)
      .values({
        id: 'lmstudio::ember',
        providerId: 'lmstudio',
        modelId: 'ember',
        name: 'ember',
        capabilities: [],
        supportsStreaming: true,
        orderKey: generateOrderKeyBetween(null, null)
      })
      .run()

    const seeder = new LmStudioModelsSeeder()
    seeder.run(dbh.db)
    seeder.run(dbh.db)

    const models = dbh.db.select().from(userModelTable).where(eq(userModelTable.providerId, 'lmstudio')).all()
    expect(models.map((model) => model.id).sort()).toEqual([...EXPECTED_IDS].sort())
    expect(models.find((model) => model.id === 'lmstudio::think')?.capabilities).toContain('reasoning')
    expect(models.find((model) => model.id === 'lmstudio::embed')?.capabilities).toContain('embedding')
    expect(models.find((model) => model.id === 'lmstudio::embed')?.supportsStreaming).toBe(false)
    expect(models.find((model) => model.id === 'lmstudio::reranker')?.capabilities).toContain('rerank')
    expect(models.some((model) => model.id === 'lmstudio::ember')).toBe(false)
  })
})
