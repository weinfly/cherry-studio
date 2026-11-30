import { preferenceTable } from '@data/db/schemas/preference'
import { createUniqueModelId } from '@shared/data/types/model'

import type { DbType, ISeeder } from '../../types'
import { hashObject } from '../hashObject'
import { DEFAULT_MODEL_PREFERENCE_KEYS } from './cherryaiDefaultModelSeeder'

const DEFAULT_MODEL_ID = createUniqueModelId('lmstudio', 'nothink1')

/**
 * One-time migration: hidden providers must not stay selected as the default
 * chat / quick-assistant / translate model. User changes after this seeder has
 * run are preserved (SeedRunner journals by version).
 */
export class LmStudioPreferenceSeeder implements ISeeder {
  readonly name = 'lmStudioPreference'
  readonly description = 'Point default model preferences at the built-in LM Studio model'
  readonly version = hashObject({ keys: DEFAULT_MODEL_PREFERENCE_KEYS, modelId: DEFAULT_MODEL_ID })

  run(db: DbType): void {
    db.transaction((tx) => {
      for (const key of DEFAULT_MODEL_PREFERENCE_KEYS) {
        tx.insert(preferenceTable)
          .values({ scope: 'default', key, value: DEFAULT_MODEL_ID })
          .onConflictDoUpdate({
            target: [preferenceTable.scope, preferenceTable.key],
            set: { value: DEFAULT_MODEL_ID }
          })
          .run()
      }
    })
  }
}
