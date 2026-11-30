import { preferenceTable } from '@data/db/schemas/preference'

import type { DbType, ISeeder } from '../../types'
import { hashObject } from '../hashObject'

/**
 * Offline-build defaults. This fork is shipped to an intranet-only audience:
 * no update, announcement or telemetry service may reach the public internet.
 * Runs once (SeedRunner journals by version); later user changes are preserved.
 */
const OFFLINE_PREFERENCES = {
  'app.dist.offline_mode.enabled': true,
  'app.dist.auto_update.enabled': false,
  'app.notification.center.official.enabled': false,
  'app.privacy.data_collection.enabled': false
} as const

export class OfflineModePreferenceSeeder implements ISeeder {
  readonly name = 'offlineModePreference'
  readonly description = 'Disable update, announcement and telemetry defaults for the offline build'
  readonly version = hashObject(OFFLINE_PREFERENCES)

  run(db: DbType): void {
    db.transaction((tx) => {
      for (const [key, value] of Object.entries(OFFLINE_PREFERENCES)) {
        tx.insert(preferenceTable)
          .values({ scope: 'default', key, value })
          .onConflictDoUpdate({
            target: [preferenceTable.scope, preferenceTable.key],
            set: { value }
          })
          .run()
      }
    })
  }
}
