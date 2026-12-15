<script setup lang="ts">
import { ref, watch } from 'vue'
import { ImageOff, LoaderCircle, Trash2 } from 'lucide-vue-next'
import ImagePreviewLightbox from '@/components/lib/ImagePreviewLightbox.vue'
import type { CommentAttachment } from '@/types/comment'
import { getFileNameWithoutExtension } from '@/utils/fileName'

const props = defineProps<{
  attachments: CommentAttachment[]
  currentUserId: string | null
  isLoading: boolean
  isUploading: boolean
  isDisabled: boolean
  deletingAttachmentId: string | null
}>()

const emit = defineEmits<{
  remove: [attachment: CommentAttachment]
}>()

const selectedAttachment = ref<CommentAttachment | null>(null)
const brokenAttachmentIds = ref<Set<string>>(new Set())

watch(
  () => props.attachments,
  (attachments) => {
    if (
      selectedAttachment.value &&
      !attachments.some((attachment) => attachment.id === selectedAttachment.value?.id)
    ) {
      selectedAttachment.value = null
    }
  },
)

const markAttachmentBroken = (attachmentId: string) => {
  brokenAttachmentIds.value = new Set([...brokenAttachmentIds.value, attachmentId])
}
</script>

<template>
  <div>
    <div
      v-if="props.isLoading || props.isUploading"
      class="mt-2 flex items-center gap-2 text-xs text-muted-foreground"
    >
      <LoaderCircle class="size-3 animate-spin" aria-hidden="true" />
      {{ props.isUploading ? 'Uploading images...' : 'Loading images...' }}
    </div>

    <div v-if="props.attachments.length > 0" class="mt-3 flex flex-wrap gap-2">
      <div
        v-for="attachment in props.attachments"
        :key="attachment.id"
        class="group relative size-24 overflow-hidden rounded-md border border-border bg-muted"
      >
        <button
          v-if="
            attachment.signedUrl && !attachment.urlError && !brokenAttachmentIds.has(attachment.id)
          "
          type="button"
          class="size-full cursor-zoom-in"
          :aria-label="`Preview ${getFileNameWithoutExtension(attachment.fileName)}`"
          @click="selectedAttachment = attachment"
        >
          <img
            :src="attachment.signedUrl"
            :alt="getFileNameWithoutExtension(attachment.fileName)"
            class="size-full object-cover"
            loading="lazy"
            @error="markAttachmentBroken(attachment.id)"
          />
        </button>
        <div
          v-else
          class="flex size-full flex-col items-center justify-center gap-1 p-2 text-center text-xs text-muted-foreground"
          role="img"
          :aria-label="`${getFileNameWithoutExtension(attachment.fileName)} preview unavailable`"
          :title="attachment.urlError ?? 'Image could not be loaded.'"
        >
          <ImageOff class="size-5" aria-hidden="true" />
          <span>Image unavailable</span>
        </div>

        <button
          v-if="attachment.uploadedBy === props.currentUserId"
          type="button"
          :aria-label="`Remove ${getFileNameWithoutExtension(attachment.fileName)}`"
          :disabled="props.isDisabled || props.deletingAttachmentId !== null"
          class="absolute right-1 top-1 rounded-full bg-black/70 p-1.5 text-white opacity-100 transition hover:bg-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
          @click.stop="emit('remove', attachment)"
        >
          <LoaderCircle
            v-if="props.deletingAttachmentId === attachment.id"
            class="size-3 animate-spin"
            aria-hidden="true"
          />
          <Trash2 v-else class="size-3" aria-hidden="true" />
        </button>
      </div>
    </div>

    <ImagePreviewLightbox
      :open="selectedAttachment !== null"
      :src="selectedAttachment?.signedUrl ?? ''"
      :alt="
        selectedAttachment
          ? getFileNameWithoutExtension(selectedAttachment.fileName)
          : 'Comment image'
      "
      @close="selectedAttachment = null"
    />
  </div>
</template>
