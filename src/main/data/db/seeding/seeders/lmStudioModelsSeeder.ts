import { eq, inArray } from 'drizzle-orm'

import type { InsertUserModelRow } from '@data/db/schemas/userModel'
import { userModelTable } from '@data/db/schemas/userModel'
import { insertManyWithOrderKey } from '@data/services/utils/orderKey'
import {
  createUniqueModelId,
  MODEL_CAPABILITY,
  type ModelCapability
} from '@shared/data/types/model'

import type { DbType, ISeeder } from '../../types'
import { hashObject } from '../hashObject'

/** LM Studio is the only model service in this fork; these are its shipped models. */
const LM_STUDIO_PROVIDER_ID = 'lmstudio'

interface BuiltinModelSpec {
  id: string
  capabilities: ModelCapability[]
  supportsStreaming: boolean
}

const BUILTIN_MODELS: readonly BuiltinModelSpec[] = [
  { id: 'nothink1', capabilities: [], supportsStreaming: true },
  { id: 'think', capabilities: [MODEL_CAPABILITY.REASONING], supportsStreaming: true },
  { id: 'translate', capabilities: [], supportsStreaming: true },
  { id: 'embed', capabilities: [MODEL_CAPABILITY.EMBEDDING], supportsStreaming: false },
  { id: 'reranker', capabilities: [MODEL_CAPABILITY.RERANK], supportsStreaming: false }
]

type LmStudioModelRow = Omit<InsertUserModelRow, 'orderKey'>

function createModelRows(): LmStudioModelRow[] {
  return BUILTIN_MODELS.map((spec) => ({
    id: createUniqueModelId(LM_STUDIO_PROVIDER_ID, spec.id),
    providerId: LM_STUDIO_PROVIDER_ID,
    modelId: spec.id,
    presetModelId: null,
    name: spec.id,
    description: null,
    group: null,
    capabilities: spec.capabilities,
    inputModalities: null,
    outputModalities: null,
    endpointTypes: null,
    contextWindow: null,
    maxInputTokens: null,
    maxOutputTokens: null,
    supportsStreaming: spec.supportsStreaming,
    reasoning: null,
    parameters: null,
    pricing: null,
    isEnabled: true,
    isHidden: false,
    isDeprecated: false,
    notes: null
  }))
}

export class LmStudioModelsSeeder implements ISeeder {
  readonly name = 'lmStudioModels'
  readonly description = 'Seed the built-in LM Studio model list'
  readonly version: string

  constructor() {
    this.version = hashObject({ providerId: LM_STUDIO_PROVIDER_ID, models: BUILTIN_MODELS })
  }

  run(db: DbType): void {
    const rows = createModelRows()

    db.transaction((tx) => {
      // Earlier builds shipped a typo'd model id; remove it so upgraded
      // installations don't keep both `ember` and `embed`.
      tx.delete(userModelTable)
        .where(eq(userModelTable.id, createUniqueModelId(LM_STUDIO_PROVIDER_ID, 'ember')))
        .run()

      const existingIds = new Set(
        tx
          .select({ id: userModelTable.id })
          .from(userModelTable)
          .where(inArray(userModelTable.id, rows.map((row) => row.id)))
          .all()
          .map((row) => row.id)
      )

      const missing = rows.filter((row) => !existingIds.has(row.id))
      if (missing.length === 0) return

      insertManyWithOrderKey(tx, userModelTable, missing, {
        pkColumn: userModelTable.id,
        scope: inArray(userModelTable.providerId, [LM_STUDIO_PROVIDER_ID])
      })
    })
  }
}
