<script setup lang="ts">
import { computed, ref } from 'vue'
import { LoaderCircle, Paperclip } from 'lucide-vue-next'
import UIImagePreview from '@/components/lib/UIImagePreview.vue'
import { Button } from '@/components/ui'
import { MAX_COMMENT_LENGTH } from '@/constants/comment'
import type { CommentAttachment, CommentThreadState, TicketComment } from '@/types/comment'
import TiptapRichTextEditor from '../TiptapRichTextEditor.vue'
import TicketCommentItem from './TicketCommentItem.vue'

const props = defineProps<{
  comment: TicketComment
  replies: TicketComment[]
  state: CommentThreadState
  authorName: (comment: TicketComment) => string
  authorAvatar: (comment: TicketComment) => string | null
}>()

const editDraft = defineModel<string>('editDraft', { default: '' })
const editImages = defineModel<File[]>('editImages', { default: () => [] })
const replyDraft = defineModel<string>('replyDraft', { default: '' })
const replyImages = defineModel<File[]>('replyImages', { default: () => [] })
const replyCharacterCount = ref(0)

const emit = defineEmits<{
  edit: [comment: TicketComment]
  delete: [comment: TicketComment]
  toggleReply: []
  saveEdit: [commentId: string]
  cancelEdit: []
  addEditAttachments: [commentId: string]
  removeAttachment: [attachment: CommentAttachment]
  cancelReply: []
  submitReply: [parentCommentId: string]
  addReplyAttachments: []
}>()

const isBusy = computed(
  () =>
    props.state.isSubmitting ||
    props.state.isUpdatingCommentId !== null ||
    props.state.isDeletingCommentId !== null ||
    props.state.isCommentSubmissionProcessing,
)
</script>

<template>
  <div class="space-y-3">
    <TicketCommentItem
      v-for="threadComment in [props.comment, ...props.replies]"
      :key="threadComment.id"
      v-model:edit-draft="editDraft"
      :comment="threadComment"
      :author-name="props.authorName(threadComment)"
      :author-avatar-url="props.authorAvatar(threadComment)"
      :current-user-id="props.state.currentUserId"
      :is-reply="Boolean(threadComment.parentCommentId)"
      :is-replyable="!threadComment.parentCommentId"
      :is-replying="props.state.replyingToCommentId === props.comment.id"
      :is-editing="props.state.editingCommentId === threadComment.id"
      :is-saving="props.state.isUpdatingCommentId === threadComment.id"
      :is-busy="isBusy"
      :is-deleting="props.state.isDeletingCommentId === threadComment.id"
      :can-save-edit="props.state.canSaveEdit"
      :edit-image-count="props.state.editImageCount"
      :is-fetching-attachments="props.state.isFetchingAttachments"
      :is-uploading-attachments="
        props.state.isUploadingAttachmentsForCommentId === threadComment.id
      "
      :is-deleting-attachment-id="props.state.isDeletingAttachmentId"
      :attachments="props.state.attachmentsByCommentId[threadComment.id] ?? []"
      v-model:edit-images="editImages"
      @edit="emit('edit', threadComment)"
      @delete="emit('delete', threadComment)"
      @reply="emit('toggleReply')"
      @save-edit="emit('saveEdit', threadComment.id)"
      @cancel-edit="emit('cancelEdit')"
      @add-attachments="emit('addEditAttachments', threadComment.id)"
      @remove-attachment="emit('removeAttachment', $event)"
    />

    <div
      v-if="props.state.replyingToCommentId === props.comment.id"
      class="ml-6 space-y-3 sm:ml-10"
    >
      <div class="overflow-hidden rounded-xl border border-input bg-background">
        <TiptapRichTextEditor
          v-model:content="replyDraft"
          placeholder="Write a reply..."
          :max-length="MAX_COMMENT_LENGTH"
          editor-class="min-h-24"
          :disabled="props.state.isCommentSubmissionProcessing || props.state.isSubmitting"
          auto-focus
          @character-count="replyCharacterCount = $event"
        >
          <template #toolbar-end>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              :disabled="props.state.isCommentSubmissionProcessing || props.state.isSubmitting"
              @mousedown.prevent
              @click="emit('addReplyAttachments')"
            >
              <Paperclip aria-hidden="true" />
              Add attachments
              <span v-if="props.state.replyImageCount">{{ props.state.replyImageCount }}/5</span>
            </Button>
          </template>
          <template #attachments>
            <UIImagePreview v-model="replyImages" multiple :disabled="isBusy" />
          </template>
        </TiptapRichTextEditor>
      </div>

      <div class="flex justify-end gap-2">
        <Button
          size="sm"
          variant="outline"
          :disabled="props.state.isSubmitting"
          @click="emit('cancelReply')"
        >
          Cancel
        </Button>
        <Button
          size="sm"
          :disabled="
            props.state.isSubmitting ||
            props.state.isCommentSubmissionProcessing ||
            props.state.isUpdatingCommentId !== null ||
            props.state.isDeletingCommentId !== null ||
            replyCharacterCount >= MAX_COMMENT_LENGTH ||
            !props.state.canSubmitReply
          "
          @click="emit('submitReply', props.comment.id)"
        >
          <LoaderCircle
            v-if="props.state.isCommentSubmissionProcessing || props.state.isSubmitting"
            class="animate-spin"
            aria-hidden="true"
          />
          {{
            props.state.isCommentSubmissionProcessing || props.state.isSubmitting
              ? 'Submitting...'
              : 'Submit reply'
          }}
        </Button>
      </div>
    </div>
  </div>
</template>
