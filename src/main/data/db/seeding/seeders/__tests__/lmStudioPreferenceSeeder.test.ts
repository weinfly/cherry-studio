import { setupTestDatabase } from '@test-helpers/db'
import { and, eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

import { preferenceTable } from '@data/db/schemas/preference'
import { LmStudioPreferenceSeeder } from '@data/db/seeding/seeders/lmStudioPreferenceSeeder'

describe('LmStudioPreferenceSeeder', () => {
  const dbh = setupTestDatabase()

  it('points all default model preferences at the LM Studio model', () => {
    dbh.db
      .insert(preferenceTable)
      .values({ scope: 'default', key: 'chat.default_model_id', value: 'cherryai::default' })
      .run()

    new LmStudioPreferenceSeeder().run(dbh.db)

    const rows = dbh.db
      .select()
      .from(preferenceTable)
      .where(eq(preferenceTable.scope, 'default'))
      .all()
    expect(rows).toHaveLength(3)
    expect(rows.every((row) => row.value === 'lmstudio::nothink1')).toBe(true)
    expect(
      dbh.db
        .select()
        .from(preferenceTable)
        .where(and(eq(preferenceTable.scope, 'default'), eq(preferenceTable.key, 'chat.default_model_id')))
        .get()?.value
    ).toBe('lmstudio::nothink1')
  })
})
