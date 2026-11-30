import type { Provider } from '@shared/data/types/provider'

/**
 * This fork exposes LM Studio as the only model service. The gate is shared by
 * the settings provider list and the model selector's "open settings" action,
 * so a single predicate keeps both surfaces consistent.
 */
export function isProviderSettingsListVisibleProvider(provider: Provider): boolean {
  return provider.id === 'lmstudio'
}
