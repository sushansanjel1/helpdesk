<script setup lang="ts">
import { computed, ref, toRef } from 'vue'
import { Paperclip } from 'lucide-vue-next'
import { Button } from '@/components/ui'
import ImageUploadDialog from '@/components/lib/ImageUploadDialog.vue'
import { MAX_COMMENT_IMAGE_ATTACHMENTS } from '@/constants/attachment'
import { useTicketCommentsController } from '@/composable/useTicketCommentsController'
import type { CommentAttachment } from '@/types/comment'
import CommentDeleteDialog from './CommentDeleteDialog.vue'
import CommentEditor from './CommentEditor.vue'
import TicketCommentThread from './TicketCommentThread.vue'
import AttachmentDeleteDialog from '@/components/tickets/AttachmentDeleteDialog.vue'
import { getFileNameWithoutExtension } from '@/utils/fileName'

const props = defineProps<{
  ticketId: number
}>()

const pendingAttachmentDelete = ref<CommentAttachment | null>(null)
const isAttachmentDeleteDialogOpen = ref(false)

const {
  attachmentsByCommentId,
  isFetching,
  isFetchingAttachments,
  isSubmitting,
  isUpdatingCommentId,
  isDeletingCommentId,
  isUploadingAttachmentsForCommentId,
  isDeletingAttachmentId,
  errorMessage,
  attachmentErrorMessage,
  draft,
  draftImages,
  editingCommentId,
  editDraft,
  editImages,
  replyingToCommentId,
  replyDraft,
  replyImages,
  isCommentSubmissionProcessing,
  attachmentDialogFiles,
  isDeleteConfirmationOpen,
  commentPendingDelete,
  isAttachmentDialogOpen,
  attachmentDialogTitle,
  attachmentDialogMaxFiles,
  currentUserId,
  canSaveEdit,
  canSubmitReply,
  topLevelComments,
  authorName,
  authorAvatar,
  repliesFor,
  openAttachmentDialog,
  cancelAttachmentDialog,
  saveAttachmentDialog,
  removeAttachment,
  startEditing,
  cancelEditing,
  toggleReply,
  cancelReply,
  submitReply,
  saveEditedComment,
  requestDelete,
  confirmDelete,
  submitComment,
} = useTicketCommentsController(toRef(props, 'ticketId'))

const requestAttachmentDelete = (attachment: CommentAttachment) => {
  if (isDeletingAttachmentId.value !== null) return

  pendingAttachmentDelete.value = attachment
  isAttachmentDeleteDialogOpen.value = true
}

const confirmAttachmentDelete = async () => {
  const attachment = pendingAttachmentDelete.value
  if (!attachment || isDeletingAttachmentId.value !== null) return

  const removed = await removeAttachment(attachment)
  if (!removed) return

  isAttachmentDeleteDialogOpen.value = false
  pendingAttachmentDelete.value = null
}

const threadState = computed(() => ({
  currentUserId: currentUserId.value,
  editingCommentId: editingCommentId.value,
  replyingToCommentId: replyingToCommentId.value,
  isUpdatingCommentId: isUpdatingCommentId.value,
  isDeletingCommentId: isDeletingCommentId.value,
  isSubmitting: isSubmitting.value,
  isCommentSubmissionProcessing: isCommentSubmissionProcessing.value,
  canSaveEdit: canSaveEdit.value,
  canSubmitReply: canSubmitReply.value,
  editImageCount: editImages.value.length,
  replyImageCount: replyImages.value.length,
  isFetchingAttachments: isFetchingAttachments.value,
  isUploadingAttachmentsForCommentId: isUploadingAttachmentsForCommentId.value,
  isDeletingAttachmentId: isDeletingAttachmentId.value,
  attachmentsByCommentId: attachmentsByCommentId.value,
}))
</script>

<template>
  <section class="space-y-5 rounded-lg border border-border bg-card p-5">
    <h2 class="text-lg font-semibold">Comments</h2>

    <div v-if="isFetching" class="py-6 text-center text-sm text-muted-foreground">
      Loading comments...
    </div>

    <div
      v-if="errorMessage && !isFetching"
      role="alert"
      class="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
    >
      {{ errorMessage }}
    </div>

    <div
      v-if="attachmentErrorMessage && !isFetchingAttachments"
      role="alert"
      class="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
    >
      {{ attachmentErrorMessage }}
    </div>

    <div
      v-if="!isFetching && topLevelComments.length === 0"
      class="py-4 text-sm text-muted-foreground"
    >
      No comments yet. Start the conversation.
    </div>

    <ol v-if="!isFetching && topLevelComments.length > 0" class="space-y-5">
      <li
        v-for="comment in topLevelComments"
        :key="comment.id"
        class="border-b border-border pb-5 last:border-0 last:pb-0"
      >
        <TicketCommentThread
          v-model:edit-draft="editDraft"
          v-model:edit-images="editImages"
          v-model:reply-draft="replyDraft"
          v-model:reply-images="replyImages"
          :comment="comment"
          :replies="repliesFor(comment.id)"
          :state="threadState"
          :author-name="authorName"
          :author-avatar="authorAvatar"
          @edit="startEditing"
          @delete="requestDelete"
          @toggle-reply="toggleReply(comment)"
          @save-edit="saveEditedComment"
          @cancel-edit="cancelEditing"
          @add-edit-attachments="openAttachmentDialog({ type: 'edit', commentId: $event })"
          @remove-attachment="requestAttachmentDelete"
          @cancel-reply="cancelReply"
          @submit-reply="submitReply"
          @add-reply-attachments="openAttachmentDialog({ type: 'reply' })"
        />
      </li>
    </ol>

    <CommentEditor
      v-model:content="draft"
      v-model:attachments="draftImages"
      :is-submitting="isCommentSubmissionProcessing || isSubmitting"
      @submit="submitComment"
    >
      <template #toolbar-end>
        <Button
          type="button"
          size="xs"
          variant="ghost"
          :disabled="isCommentSubmissionProcessing || isSubmitting"
          @mousedown.prevent
          @click="openAttachmentDialog({ type: 'comment' })"
        >
          <Paperclip aria-hidden="true" />
          Add attachments
          <span v-if="draftImages.length">{{ draftImages.length }}/5</span>
        </Button>
      </template>
    </CommentEditor>

    <ImageUploadDialog
      v-model:open="isAttachmentDialogOpen"
      v-model:files="attachmentDialogFiles"
      :title="attachmentDialogTitle"
      accept="image/jpeg, image/png, image/webp, image/gif"
      :max-size="5"
      :max-files="attachmentDialogMaxFiles"
      :disabled="isCommentSubmissionProcessing || isSubmitting"
      confirm-label="Done"
      :empty-message="`This comment already has the maximum of ${MAX_COMMENT_IMAGE_ATTACHMENTS} images.`"
      @cancel="cancelAttachmentDialog"
      @confirm="saveAttachmentDialog"
    />

    <CommentDeleteDialog
      v-model:open="isDeleteConfirmationOpen"
      :comment="commentPendingDelete"
      :deleting-comment-id="isDeletingCommentId"
      @confirm="confirmDelete"
      @dismiss="commentPendingDelete = null"
    />

    <AttachmentDeleteDialog
      v-model:open="isAttachmentDeleteDialogOpen"
      :file-name="
        pendingAttachmentDelete
          ? getFileNameWithoutExtension(pendingAttachmentDelete.fileName)
          : null
      "
      context-description="this comment or reply"
      :is-deleting="isDeletingAttachmentId !== null"
      @confirm="confirmAttachmentDelete"
      @dismiss="pendingAttachmentDelete = null"
    />
  </section>
</template>
