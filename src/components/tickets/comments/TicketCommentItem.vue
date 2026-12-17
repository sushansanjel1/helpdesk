<script setup lang="ts">
import { computed } from 'vue'
import { LoaderCircle, Paperclip, Pencil, Reply, Trash2 } from 'lucide-vue-next'
import RelativeTime from '@/components/lib/RelativeTime.vue'
import UIImagePreview from '@/components/lib/UIImagePreview.vue'
import { Button } from '@/components/ui'
import type { CommentAttachment, TicketComment } from '@/types/comment'
import { sanitizeRichText } from '@/lib/utils'
import TiptapRichTextEditor from '../TiptapRichTextEditor.vue'
import CommentAttachmentGallery from './CommentAttachmentGallery.vue'

const props = defineProps<{
  comment: TicketComment
  authorName: string
  authorAvatarUrl: string | null
  currentUserId: string | null
  isReply: boolean
  isReplyable: boolean
  isReplying: boolean
  isEditing: boolean
  isSaving: boolean
  isBusy: boolean
  isDeleting: boolean
  canSaveEdit: boolean
  editImageCount: number
  isFetchingAttachments: boolean
  isUploadingAttachments: boolean
  isDeletingAttachmentId: string | null
  attachments: CommentAttachment[]
}>()

const editDraft = defineModel<string>('editDraft', { default: '' })
const editImages = defineModel<File[]>('editImages', { default: () => [] })

const emit = defineEmits<{
  edit: []
  delete: []
  reply: []
  saveEdit: []
  cancelEdit: []
  addAttachments: []
  removeAttachment: [attachment: CommentAttachment]
}>()

const editedTimestamp = computed(() => {
  const timestamp = props.comment.updatedAt?.trim()
  return timestamp || null
})

const authorInitial = computed(() => props.authorName.charAt(0).toUpperCase() || 'U')
</script>

<template>
  <div class="flex gap-3" :class="props.isReply ? 'ml-6 border-l border-border pl-4 sm:ml-10' : ''">
    <div
      class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-sm font-semibold text-blue-700"
    >
      <img
        v-if="props.authorAvatarUrl"
        :src="props.authorAvatarUrl"
        :alt="`${props.authorName}'s avatar`"
        class="h-full w-full object-cover"
      />
      <span v-else>{{ authorInitial }}</span>
    </div>

    <div class="min-w-0 flex-1">
      <div class="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div class="flex flex-wrap items-baseline gap-x-2">
          <span class="text-sm font-medium">{{ props.authorName }}</span>
          <span
            v-if="editedTimestamp"
            class="comment-timestamp cursor-pointer text-xs text-muted-foreground"
          >
            Edited · <RelativeTime :timestamp="editedTimestamp" />
          </span>
          <span v-else class="comment-timestamp cursor-pointer text-xs text-muted-foreground">
            <RelativeTime :timestamp="props.comment.createdAt" />
          </span>
        </div>

        <div class="flex items-center gap-1">
          <Button
            v-if="props.isReplyable"
            type="button"
            size="xs"
            variant="ghost"
            :disabled="props.isBusy"
            @click="emit('reply')"
          >
            <Reply aria-hidden="true" />
            {{ props.isReplying ? 'Cancel reply' : 'Reply' }}
          </Button>

          <template v-if="props.comment.userId === props.currentUserId">
            <Button
              v-if="!props.isEditing"
              type="button"
              size="xs"
              variant="ghost"
              :disabled="props.isBusy"
              @click="emit('edit')"
            >
              <Pencil aria-hidden="true" />
              Edit
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              class="text-destructive hover:text-destructive"
              :disabled="props.isBusy"
              @click="emit('delete')"
            >
              <LoaderCircle v-if="props.isDeleting" class="animate-spin" aria-hidden="true" />
              <Trash2 v-else aria-hidden="true" />
              {{ props.isDeleting ? 'Deleting...' : 'Delete' }}
            </Button>
          </template>
        </div>
      </div>

      <div v-if="props.isEditing" class="space-y-3">
        <div class="overflow-hidden rounded-xl border border-input bg-background">
          <TiptapRichTextEditor
            v-model:content="editDraft"
            placeholder="Edit your comment..."
            editor-class="min-h-24"
            :disabled="props.isSaving || props.isBusy"
            auto-focus
          >
            <template #toolbar-end>
              <Button
                type="button"
                size="xs"
                variant="ghost"
                :disabled="props.isBusy"
                @mousedown.prevent
                @click="emit('addAttachments')"
              >
                <Paperclip aria-hidden="true" />
                Add attachments
                <span v-if="props.editImageCount">{{ props.editImageCount }}/5</span>
              </Button>
            </template>
            <template #attachments>
              <UIImagePreview v-model="editImages" multiple :disabled="props.isBusy" />
            </template>
          </TiptapRichTextEditor>
        </div>

        <div class="flex justify-end gap-2">
          <Button size="sm" variant="outline" :disabled="props.isBusy" @click="emit('cancelEdit')">
            Cancel
          </Button>
          <Button
            size="sm"
            :disabled="props.isBusy || !props.canSaveEdit"
            @click="emit('saveEdit')"
          >
            <LoaderCircle v-if="props.isSaving" class="animate-spin" aria-hidden="true" />
            {{ props.isSaving ? 'Saving...' : 'Save' }}
          </Button>
        </div>
      </div>
      <div
        v-else
        class="comment-content text-sm leading-6"
        v-html="sanitizeRichText(props.comment.content)"
      />

      <CommentAttachmentGallery
        :attachments="props.attachments"
        :current-user-id="props.currentUserId"
        :is-loading="props.isFetchingAttachments"
        :is-uploading="props.isUploadingAttachments"
        :is-disabled="props.isBusy"
        :deleting-attachment-id="props.isDeletingAttachmentId"
        @remove="emit('removeAttachment', $event)"
      />
    </div>
  </div>
</template>

<style scoped>
.comment-content {
  overflow-wrap: anywhere;
}

.comment-content :deep(pre) {
  max-width: 100%;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.comment-timestamp :deep(time) {
  cursor: pointer;
}

.comment-content :deep(p) {
  margin: 0 0 0.5rem;
}

.comment-content :deep(p:last-child) {
  margin-bottom: 0;
}

.comment-content :deep(ul) {
  list-style: disc;
  margin: 0.5rem 0;
  padding-left: 1.5rem;
}

.comment-content :deep(ol) {
  list-style: decimal;
  margin: 0.5rem 0;
  padding-left: 1.5rem;
}

.comment-content :deep(a) {
  color: #1d4ed8;
  text-decoration: underline;
}
</style>
