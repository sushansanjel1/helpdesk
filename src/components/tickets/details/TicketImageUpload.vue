<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Button } from '@/components/ui'
import { MAX_TICKET_IMAGE_ATTACHMENTS } from '@/constants/ticket'
import { Download, LoaderCircle, Trash2 } from 'lucide-vue-next'
import AttachmentDeleteDialog from '@/components/tickets/AttachmentDeleteDialog.vue'
import ImageUploadDialog from '@/components/lib/ImageUploadDialog.vue'
import ImagePreviewLightbox from '@/components/lib/ImagePreviewLightbox.vue'
import type { TicketAttachment } from '@/services/ticketAttachmentService'
import { getFileNameWithoutExtension } from '@/utils/fileName'

const props = defineProps<{
  attachments: TicketAttachment[]
  isLoading: boolean
  error: string | null
  isUploading: boolean
  currentUserId: string | null
  deletingAttachmentId: string | null
  downloadingAttachmentIds: Set<string>
}>()

const files = defineModel<File[]>('files', { default: () => [] })
const isDialogOpen = ref(false)
const isDeleteConfirmationOpen = ref(false)
const attachmentPendingDelete = ref<TicketAttachment | null>(null)
const selectedPreview = ref<TicketAttachment | null>(null)
const remainingImageSlots = computed(() =>
  Math.max(0, MAX_TICKET_IMAGE_ATTACHMENTS - props.attachments.length),
)
const canAddImage = computed(
  () => !props.isLoading && !props.error && !props.isUploading && remainingImageSlots.value > 0,
)
const emit = defineEmits<{
  upload: [files: File[]]
  remove: [attachment: TicketAttachment]
  download: [attachment: TicketAttachment]
}>()

watch(
  () => props.isUploading,
  (isUploading, wasUploading) => {
    if (wasUploading && !isUploading && files.value.length === 0) {
      isDialogOpen.value = false
    }
  },
)

watch(isDialogOpen, (isOpen) => {
  if (!isOpen && !props.isUploading) {
    files.value = []
  }
})

watch(
  () => props.attachments,
  (attachments) => {
    if (
      selectedPreview.value &&
      !attachments.some((attachment) => attachment.id === selectedPreview.value?.id)
    ) {
      selectedPreview.value = null
    }

    if (
      attachmentPendingDelete.value &&
      !attachments.some(({ id }) => id === attachmentPendingDelete.value?.id)
    ) {
      isDeleteConfirmationOpen.value = false
      attachmentPendingDelete.value = null
    }
  },
)

function requestDelete(attachment: TicketAttachment) {
  if (props.deletingAttachmentId !== null) return

  attachmentPendingDelete.value = attachment
  isDeleteConfirmationOpen.value = true
}

function confirmDelete() {
  if (!attachmentPendingDelete.value || props.deletingAttachmentId !== null) return

  emit('remove', attachmentPendingDelete.value)
}

function uploadFiles() {
  if (!canAddImage.value || files.value.length === 0) return
  emit('upload', [...files.value])
}
</script>

<template>
  <section class="space-y-3">
    <div class="flex items-center justify-between">
      <span v-if="!isLoading && !error" class="text-xs text-muted-foreground">
        {{ attachments.length }} / {{ MAX_TICKET_IMAGE_ATTACHMENTS }} images
      </span>

      <Button size="sm" variant="outline" :disabled="!canAddImage" @click="isDialogOpen = true">
        Add images
      </Button>

    </div>

    <ImageUploadDialog
      v-model:open="isDialogOpen"
      v-model:files="files"
      title="Add ticket images"
      description="Select multiple images to upload them together."
      :multiple="true"
      :max-files="remainingImageSlots"
      :disabled="!canAddImage"
      :is-processing="isUploading"
      confirm-label="Upload images"
      @confirm="uploadFiles"
    />

    <div v-if="isLoading" class="text-sm text-muted-foreground">Loading attachments...</div>

    <div
      v-else-if="error"
      class="rounded-lg border border-destructive/30 p-4 text-sm text-destructive"
    >
      {{ error }}
    </div>

    <div v-else class="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div
        v-for="attachment in attachments"
        :key="attachment.id"
        class="group relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
      >
        <button
          type="button"
          :aria-label="`Preview ${getFileNameWithoutExtension(attachment.file_name)}`"
          :title="getFileNameWithoutExtension(attachment.file_name)"
          class="block w-full cursor-zoom-in text-left"
          @click="selectedPreview = attachment"
        >
          <img
            :src="attachment.signedUrl"
            :alt="getFileNameWithoutExtension(attachment.file_name)"
            class="h-40 w-full object-cover"
          />
        </button>

        <a
          :href="attachment.signedUrl"
          target="_blank"
          rel="noopener noreferrer"
          :title="getFileNameWithoutExtension(attachment.file_name)"
          class="block truncate px-3 py-2 text-xs text-muted-foreground"
        >
          {{ getFileNameWithoutExtension(attachment.file_name) }}
        </a>

        <button
          type="button"
          :aria-label="`Download ${getFileNameWithoutExtension(attachment.file_name)}`"
          :title="
            props.downloadingAttachmentIds.has(attachment.id)
              ? 'Downloading image...'
              : 'Download image'
          "
          :disabled="props.downloadingAttachmentIds.has(attachment.id)"
          class="absolute right-12 top-2 rounded-full bg-black/70 p-2 text-white opacity-100 transition hover:bg-blue-600 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
          @click.stop="emit('download', attachment)"
        >
          <LoaderCircle
            v-if="props.downloadingAttachmentIds.has(attachment.id)"
            class="size-4 animate-spin"
            aria-hidden="true"
          />
          <Download v-else class="size-4" aria-hidden="true" />
        </button>

        <button
          v-if="currentUserId === attachment.uploaded_by"
          type="button"
          :aria-label="`Remove ${getFileNameWithoutExtension(attachment.file_name)}`"
          :title="deletingAttachmentId === attachment.id ? 'Removing image...' : 'Remove image'"
          :disabled="deletingAttachmentId !== null"
          class="absolute right-2 top-2 rounded-full bg-black/70 p-2 text-white opacity-100 transition hover:bg-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
          @click.stop="requestDelete(attachment)"
        >
          <Trash2 class="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>

    <ImagePreviewLightbox
      :open="selectedPreview !== null"
      :src="selectedPreview?.signedUrl ?? ''"
      :alt="
        selectedPreview
          ? getFileNameWithoutExtension(selectedPreview.file_name)
          : 'Ticket image'
      "
      @close="selectedPreview = null"
    />

    <AttachmentDeleteDialog
      v-model:open="isDeleteConfirmationOpen"
      :file-name="
        attachmentPendingDelete
          ? getFileNameWithoutExtension(attachmentPendingDelete.file_name)
          : null
      "
      context-description="this ticket"
      :is-deleting="deletingAttachmentId !== null"
      @confirm="confirmDelete"
      @dismiss="attachmentPendingDelete = null"
    />
  </section>
</template>
