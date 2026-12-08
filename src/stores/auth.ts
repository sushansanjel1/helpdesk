import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { UserProfile } from '@/types/auth'
import { authService } from '@/services/authService'
import { USER_ROLE } from '@/constants'

type ProfileFetch = {
  userId: string
  requestId: number
  promise: Promise<void>
  refreshPending: boolean
}

export const useAuthStore = defineStore('auth', () => {
  //State
  const profile = ref<UserProfile | null>(null)
  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)
  const isUploadingAvatar = ref(false)
  const isUpdatingProfile = ref(false)
  let currentUserId: string | null = null
  let latestProfileRequestId = 0
  let activeProfileFetch: ProfileFetch | null = null

  //Computed Properties
  const role = computed(() => profile.value?.role ?? null)

  const isAdmin = computed(() => role.value === USER_ROLE.ADMIN)
  const isManager = computed(() => role.value === USER_ROLE.MANAGER)
  const isCustomer = computed(() => role.value === USER_ROLE.CUSTOMER)

  const canManageTickets = computed(() => isAdmin.value || isManager.value)

  //Actions
  const setAuthenticatedUser = (userId: string | null): void => {
    if (currentUserId === userId) return

    currentUserId = userId
    latestProfileRequestId += 1
    activeProfileFetch = null
    profile.value = null
    errorMessage.value = null
    isLoading.value = false
  }

  const isCurrentProfileFetch = (request: ProfileFetch): boolean =>
    activeProfileFetch === request &&
    currentUserId === request.userId &&
    latestProfileRequestId === request.requestId

  const startProfileFetch = (userId: string): Promise<void> => {
    const request: ProfileFetch = {
      userId,
      requestId: ++latestProfileRequestId,
      promise: Promise.resolve(),
      refreshPending: false,
    }

    activeProfileFetch = request
    isLoading.value = true
    errorMessage.value = null

    request.promise = Promise.resolve()
      .then(async () => {
        do {
          errorMessage.value = null

          try {
            const fetchedProfile = await authService.getCurrentProfile()

            if (isCurrentProfileFetch(request)) {
              if (fetchedProfile && fetchedProfile.id !== userId) {
                throw new Error('Authenticated user changed while loading the profile.')
              }

              profile.value = fetchedProfile
            }
          } catch (err: unknown) {
            if (isCurrentProfileFetch(request)) {
              errorMessage.value =
                err instanceof Error ? err.message : 'Failed to retrieve user profile.'
              profile.value = null
            }
          }

          const shouldRefresh = request.refreshPending && isCurrentProfileFetch(request)
          request.refreshPending = false
          if (!shouldRefresh) break
        } while (true)
      })
      .finally(() => {
        if (isCurrentProfileFetch(request)) {
          activeProfileFetch = null
          isLoading.value = false
        }
      })

    return request.promise
  }

  const fetchProfile = async (
    userId: string,
    options: { refresh?: boolean } = {},
  ): Promise<void> => {
    setAuthenticatedUser(userId)

    if (
      activeProfileFetch?.userId === userId &&
      activeProfileFetch.requestId === latestProfileRequestId
    ) {
      if (options.refresh) activeProfileFetch.refreshPending = true
      return activeProfileFetch.promise
    }

    if (!options.refresh && profile.value?.id === userId) return

    return startProfileFetch(userId)
  }

  const clearProfile = (): void => {
    setAuthenticatedUser(null)
    profile.value = null
    errorMessage.value = null
    isLoading.value = false
  }

  const uploadAvatar = async (file: File): Promise<void> => {
    isUploadingAvatar.value = true

    try {
      const avatarUrl = await authService.uploadAvatar(file)

      if (profile.value) {
        profile.value = {
          ...profile.value,
          avatarUrl,
        }
      }
    } finally {
      isUploadingAvatar.value = false
    }
  }

  const updateProfile = async (fullName: string): Promise<void> => {
    isUpdatingProfile.value = true

    try {
      await authService.updateProfile(fullName)

      if (profile.value) {
        profile.value = {
          ...profile.value,
          fullName: fullName.trim(),
        }
      }
    } finally {
      isUpdatingProfile.value = false
    }
  }

  return {
    profile,
    role,
    isLoading,
    errorMessage,
    isAdmin,
    isManager,
    isCustomer,
    canManageTickets,
    setAuthenticatedUser,
    fetchProfile,
    clearProfile,
    isUploadingAvatar,
    uploadAvatar,
    isUpdatingProfile,
    updateProfile,
  }
})
