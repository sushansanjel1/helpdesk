<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { Pencil, Camera } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import { Button } from '../ui'
import ImageUploadDialog from '@/components/lib/ImageUploadDialog.vue'

const authStore = useAuthStore()

const emit = defineEmits<{
  (event: 'edit-profile'): void
}>()

const userName = computed(() => authStore.profile?.fullName || 'User')
const existingAvatarImageUrls = computed(() => {
  const avatarUrl = authStore.profile?.avatarUrl
  return avatarUrl ? [avatarUrl] : []
})

const avatarDialogOpen = ref(false)
const avatarFiles = ref<File[]>([])

const uploadAvatar = async () => {
  const file = avatarFiles.value[0]
  if (!file || authStore.isUploadingAvatar) return

  try {
    await authStore.uploadAvatar(file)
    toast.success('Profile picture updated successfully.')
    avatarDialogOpen.value = false
    avatarFiles.value = []
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to upload profile picture.'
    toast.error(message)
  }
}

const cancelAvatarUpload = () => {
  avatarFiles.value = []
}
</script>

<template>
  <div class="rounded-xl border border-slate-200 bg-white p-6">
    <div class="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
      <!-- Avatar and name -->
      <div class="flex items-center gap-4">
        <!-- Avatar -->
        <div class="relative h-20 w-20 shrink-0">
          <div
            class="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-xl font-semibold text-blue-700"
          >
            <img
              v-if="authStore.profile?.avatarUrl"
              :src="authStore.profile.avatarUrl"
              :alt="`${userName}'s profile picture`"
              class="h-full w-full object-cover"
            />

            <span v-else>
              {{ userName.charAt(0).toUpperCase() }}
            </span>
          </div>

          <!-- Avatar edit button -->
          <button
            type="button"
            aria-label="Change profile picture"
            title="Change profile picture"
            :disabled="authStore.isUploadingAvatar"
            class="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            @click="avatarDialogOpen = true"
          >
            <Camera v-if="!authStore.isUploadingAvatar" :size="14" />

            <span
              v-else
              class="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent"
            />
          </button>
        </div>

        <!-- User information -->
        <div>
          <h2 class="text-lg font-semibold text-slate-900">
            {{ userName }}
          </h2>

          <p class="text-sm capitalize text-slate-500">
            {{ authStore.role }}
          </p>
        </div>
      </div>

      <!-- Edit profile button -->
      <Button class="gap-2" @click="emit('edit-profile')">
        <Pencil :size="16" />
        Edit Profile
      </Button>
    </div>

    <ImageUploadDialog
      v-model:open="avatarDialogOpen"
      v-model:files="avatarFiles"
      title="Update Profile Picture"
      description="Choose a PNG, JPEG, or WebP image up to 2 MB."
      accept="image/png, image/jpeg, image/webp"
      :max-size="2"
      :max-files="1"
      :multiple="false"
      :existing-image-urls="existingAvatarImageUrls"
      :is-processing="authStore.isUploadingAvatar"
      confirm-label="Upload picture"
      processing-label="Uploading..."
      @cancel="cancelAvatarUpload"
      @confirm="uploadAvatar"
    />
  </div>
</template>
