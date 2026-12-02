import { computed, ref, watch, type Ref } from 'vue'
import { toast } from 'vue-sonner'
import { useTicketComments } from '@/composable/useTicketComments'
import { useAuthStore } from '@/stores/auth'
import type { CommentAttachment, TicketComment } from '@/types/comment'
import { hasMeaningfulText } from '@/utils/textChecker'
import { MAX_COMMENT_IMAGE_ATTACHMENTS } from '@/constants/attachment'

export type AttachmentDialogTarget =
  { type: 'comment' } | { type: 'reply' } | { type: 'edit'; commentId: string }

export function useTicketCommentsController(ticketId: Ref<number>) {
  const authStore = useAuthStore()
  const {
    comments,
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
    fetchComments,
    addComment,
    uploadCommentAttachments,
    deleteCommentAttachment,
    updateComment,
    deleteComment: deleteCommentAction,
  } = useTicketComments()

  const draft = ref('')
  const draftImages = ref<File[]>([])
  const isEditorExpanded = ref(true)
  const editingCommentId = ref<string | null>(null)
  const editDraft = ref('')
  const editImages = ref<File[]>([])
  const replyingToCommentId = ref<string | null>(null)
  const replyDraft = ref('')
  const replyImages = ref<File[]>([])
  const isCommentSubmissionProcessing = ref(false)
  const attachmentDialogTarget = ref<AttachmentDialogTarget | null>(null)
  const attachmentDialogFiles = ref<File[]>([])
  const isDeleteConfirmationOpen = ref(false)
  const commentPendingDelete = ref<TicketComment | null>(null)

  watch(isEditorExpanded, (expanded) => {
    if (!expanded) {
      draftImages.value = []
      if (attachmentDialogTarget.value?.type === 'comment') {
        attachmentDialogTarget.value = null
        attachmentDialogFiles.value = []
      }
    }
  })

  const isAttachmentDialogOpen = computed({
    get: () => attachmentDialogTarget.value !== null,
    set: (open: boolean) => {
      if (!open) {
        attachmentDialogTarget.value = null
        attachmentDialogFiles.value = []
      }
    },
  })

  const openAttachmentDialog = (target: AttachmentDialogTarget) => {
    if (isCommentSubmissionProcessing.value || isSubmitting.value) return
    if (target.type === 'edit' && isFetchingAttachments.value) {
      toast.error('Wait until the existing comment images finish loading.')
      return
    }

    attachmentDialogTarget.value = target

    if (target.type === 'comment') {
      attachmentDialogFiles.value = [...draftImages.value]
    } else if (target.type === 'reply') {
      attachmentDialogFiles.value = [...replyImages.value]
    } else {
      attachmentDialogFiles.value = [
        ...(editingCommentId.value === target.commentId ? editImages.value : []),
      ]
    }
  }

  const cancelAttachmentDialog = () => {
    attachmentDialogTarget.value = null
    attachmentDialogFiles.value = []
  }

  const saveAttachmentDialog = () => {
    if (attachmentDialogTarget.value?.type === 'comment') {
      draftImages.value = [...attachmentDialogFiles.value]
    } else if (attachmentDialogTarget.value?.type === 'reply') {
      replyImages.value = [...attachmentDialogFiles.value]
    } else if (
      attachmentDialogTarget.value?.type === 'edit' &&
      editingCommentId.value === attachmentDialogTarget.value.commentId
    ) {
      editImages.value = [...attachmentDialogFiles.value]
    }

    cancelAttachmentDialog()
  }

  watch(
    ticketId,
    async (currentTicketId) => {
      if (!Number.isInteger(currentTicketId) || currentTicketId <= 0) return

      editingCommentId.value = null
      editDraft.value = ''
      editImages.value = []
      replyingToCommentId.value = null
      replyDraft.value = ''
      replyImages.value = []
      attachmentDialogTarget.value = null
      attachmentDialogFiles.value = []
      isDeleteConfirmationOpen.value = false
      commentPendingDelete.value = null
      await fetchComments(currentTicketId)

      if (errorMessage.value) {
        toast.error(errorMessage.value)
      }
      if (attachmentErrorMessage.value) {
        toast.error(attachmentErrorMessage.value)
      }
    },
    { immediate: true },
  )

  const authorName = (comment: TicketComment) =>
    comment.authorName?.trim() ||
    (comment.userId === authStore.profile?.id ? authStore.profile.fullName?.trim() : '') ||
    'User'

  const authorAvatar = (comment: TicketComment) =>
    comment.authorAvatarUrl ||
    (comment.userId === authStore.profile?.id ? authStore.profile.avatarUrl : null)

  const currentUserId = computed(() => authStore.profile?.id ?? null)
  const canSubmit = computed(() => hasMeaningfulText(draft.value) || draftImages.value.length > 0)
  const canSaveEdit = computed(() => hasMeaningfulText(editDraft.value))
  const canSubmitReply = computed(
    () => hasMeaningfulText(replyDraft.value) || replyImages.value.length > 0,
  )
  const topLevelComments = computed(() =>
    comments.value.filter((comment) => !comment.parentCommentId),
  )

  const isOwnComment = (comment: TicketComment) => comment.userId === authStore.profile?.id

  const repliesFor = (commentId: string) =>
    comments.value.filter((comment) => comment.parentCommentId === commentId)

  const attachmentsFor = (commentId: string) => attachmentsByCommentId.value[commentId] ?? []

  const attachmentDialogTitle = computed(() => {
    const targetType = attachmentDialogTarget.value?.type
    const targetLabel =
      targetType === 'reply' ? 'reply' : targetType === 'edit' ? 'edited comment' : 'comment'

    return `Add attachments to ${targetLabel}`
  })

  const attachmentDialogMaxFiles = computed(() => {
    const target = attachmentDialogTarget.value
    if (target?.type !== 'edit') return MAX_COMMENT_IMAGE_ATTACHMENTS

    return Math.max(0, MAX_COMMENT_IMAGE_ATTACHMENTS - attachmentsFor(target.commentId).length)
  })

  const attachmentDialogExistingImageUrls = computed(() => {
    const target = attachmentDialogTarget.value
    if (target?.type !== 'edit') return []

    return attachmentsFor(target.commentId).map(({ signedUrl }) => signedUrl)
  })

  const removeAttachment = async (attachment: CommentAttachment): Promise<boolean> => {
    const removed = await deleteCommentAttachment(attachment)

    if (!removed) {
      toast.error(errorMessage.value ?? 'Failed to remove comment image.')
      return false
    }

    toast.success('Comment image removed.')
    return true
  }

  const startEditing = (comment: TicketComment) => {
    if (attachmentDialogTarget.value?.type === 'edit') cancelAttachmentDialog()
    editingCommentId.value = comment.id
    editDraft.value = comment.content
    editImages.value = []
  }

  const cancelEditing = () => {
    editingCommentId.value = null
    editDraft.value = ''
    editImages.value = []
    if (attachmentDialogTarget.value?.type === 'edit') cancelAttachmentDialog()
  }

  const toggleReply = (comment: TicketComment) => {
    if (comment.parentCommentId || isSubmitting.value) return

    if (replyingToCommentId.value === comment.id) {
      cancelReply()
      return
    }

    replyingToCommentId.value = comment.id
    replyDraft.value = ''
    replyImages.value = []
    if (attachmentDialogTarget.value?.type === 'reply') cancelAttachmentDialog()
  }

  const cancelReply = () => {
    replyingToCommentId.value = null
    replyDraft.value = ''
    replyImages.value = []
    if (attachmentDialogTarget.value?.type === 'reply') cancelAttachmentDialog()
  }

  const uploadImagesAfterCreation = async (
    comment: TicketComment,
    files: File[],
    successMessage: string,
  ) => {
    if (files.length === 0) {
      toast.success(successMessage)
      return
    }

    const result = await uploadCommentAttachments(ticketId.value, comment.id, files)
    toast.success(successMessage)

    if (!result) {
      toast.error(
        `The comment was saved, but its images could not be uploaded: ${errorMessage.value ?? 'Unknown upload error.'}`,
      )
      return
    }

    if (result.failures.length > 0) {
      const failureDetails = result.failures
        .map((failure) => `${failure.fileName}: ${failure.message}`)
        .join(' ')
      toast.error(`Some images could not be uploaded. ${failureDetails}`)
    }
  }

  const submitReply = async (parentCommentId: string) => {
    if (
      replyingToCommentId.value !== parentCommentId ||
      !canSubmitReply.value ||
      isSubmitting.value ||
      isCommentSubmissionProcessing.value
    ) {
      return
    }

    isCommentSubmissionProcessing.value = true

    try {
      const files = [...replyImages.value]
      const reply = await addComment(
        ticketId.value,
        replyDraft.value,
        parentCommentId,
        files.length > 0,
      )

      if (!reply) {
        toast.error(errorMessage.value ?? 'Failed to add reply.')
        return
      }

      cancelReply()
      await uploadImagesAfterCreation(reply, files, 'Reply added.')
    } finally {
      isCommentSubmissionProcessing.value = false
    }
  }

  const saveEditedComment = async (commentId: string) => {
    if (!canSaveEdit.value || isUpdatingCommentId.value || isCommentSubmissionProcessing.value) {
      return
    }

    isCommentSubmissionProcessing.value = true

    try {
      const files = [...editImages.value]
      const comment = await updateComment(commentId, editDraft.value)

      if (!comment) {
        toast.error(errorMessage.value ?? 'Failed to update comment.')
        return
      }

      editingCommentId.value = null
      editDraft.value = ''
      editImages.value = []
      await uploadImagesAfterCreation(comment, files, 'Comment updated.')
    } finally {
      isCommentSubmissionProcessing.value = false
    }
  }

  const requestDelete = (comment: TicketComment) => {
    if (!isOwnComment(comment) || isDeletingCommentId.value) return

    commentPendingDelete.value = comment
    isDeleteConfirmationOpen.value = true
  }

  const confirmDelete = async () => {
    const comment = commentPendingDelete.value
    if (!comment || isDeletingCommentId.value) return

    const deletedCommentIds = new Set([
      comment.id,
      ...comments.value
        .filter((item) => item.parentCommentId === comment.id)
        .map((item) => item.id),
    ])
    const deleted = await deleteCommentAction(comment.id)

    if (!deleted) {
      toast.error(errorMessage.value ?? 'Failed to delete comment.')
      return
    }

    if (editingCommentId.value && deletedCommentIds.has(editingCommentId.value)) {
      cancelEditing()
    }
    if (replyingToCommentId.value === comment.id) cancelReply()

    isDeleteConfirmationOpen.value = false
    commentPendingDelete.value = null
    toast.success('Comment deleted.')
  }

  const submitComment = async () => {
    if (!canSubmit.value || isSubmitting.value || isCommentSubmissionProcessing.value) return

    isCommentSubmissionProcessing.value = true

    try {
      const files = [...draftImages.value]
      const comment = await addComment(ticketId.value, draft.value, undefined, files.length > 0)

      if (!comment) {
        toast.error(errorMessage.value ?? 'Failed to add comment.')
        return
      }

      draft.value = ''
      draftImages.value = []
      isEditorExpanded.value = false
      await uploadImagesAfterCreation(comment, files, 'Comment added.')
    } finally {
      isCommentSubmissionProcessing.value = false
    }
  }

  return {
    comments,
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
    isEditorExpanded,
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
    attachmentDialogExistingImageUrls,
    currentUserId,
    canSubmit,
    canSaveEdit,
    canSubmitReply,
    topLevelComments,
    authorName,
    authorAvatar,
    repliesFor,
    attachmentsFor,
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
  }
}
