import { usePreference } from '@data/hooks/usePreference'

/** Intranet-only build flag. Test mocks leave it undefined, so existing tests keep their behavior. */
export function useOfflineMode(): boolean {
  const [enabled] = usePreference('app.dist.offline_mode.enabled')
  return enabled === true
}
