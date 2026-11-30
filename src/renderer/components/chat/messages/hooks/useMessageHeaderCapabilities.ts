import { useCallback, useMemo } from 'react'

import type { MessageListActions, MessageListMeta } from '@renderer/components/chat/messages/types'
import useAvatar from '@renderer/hooks/useAvatar'
import { useOfflineMode } from '@renderer/hooks/useOfflineMode'
import { openSettingsTab } from '@renderer/services/mainWindowNavigation'

export function useMessageHeaderCapabilities(): Pick<MessageListMeta, 'userProfile'> &
  Pick<MessageListActions, 'openUserProfile'> {
  const avatar = useAvatar()
  const offline = useOfflineMode()

  const openUserProfile = useCallback<NonNullable<MessageListActions['openUserProfile']>>(() => {
    openSettingsTab(offline ? undefined : '/settings/profile')
  }, [offline])

  return useMemo(
    () => ({
      userProfile: {
        avatar
      },
      openUserProfile
    }),
    [avatar, openUserProfile]
  )
}
