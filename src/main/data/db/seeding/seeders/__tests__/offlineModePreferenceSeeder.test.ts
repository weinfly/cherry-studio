import { setupTestDatabase } from '@test-helpers/db'
import { and, eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

import { preferenceTable } from '@data/db/schemas/preference'
import { OfflineModePreferenceSeeder } from '@data/db/seeding/seeders/offlineModePreferenceSeeder'

describe('OfflineModePreferenceSeeder', () => {
  const dbh = setupTestDatabase()

  it('forces offline defaults even when an existing profile had them enabled', () => {
    dbh.db
      .insert(preferenceTable)
      .values([
        { scope: 'default', key: 'app.dist.auto_update.enabled', value: true },
        { scope: 'default', key: 'app.notification.center.official.enabled', value: true },
        { scope: 'default', key: 'app.privacy.data_collection.enabled', value: true }
      ])
      .run()

    new OfflineModePreferenceSeeder().run(dbh.db)

    const read = (key: string) =>
      dbh.db
        .select()
        .from(preferenceTable)
        .where(and(eq(preferenceTable.scope, 'default'), eq(preferenceTable.key, key)))
        .get()?.value

    expect(read('app.dist.offline_mode.enabled')).toBe(true)
    expect(read('app.dist.auto_update.enabled')).toBe(false)
    expect(read('app.notification.center.official.enabled')).toBe(false)
    expect(read('app.privacy.data_collection.enabled')).toBe(false)
  })
})
