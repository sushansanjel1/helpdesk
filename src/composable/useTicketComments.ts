import { ref } from 'vue'
import { ticketCommentService } from '@/services/ticketCommentService'
import type { CommentAttachment, TicketComment } from '@/types/comment'
import { commentAttachmentService } from '@/services/commentAttachmentService'
import type { CommentAttachmentUploadResult } from '@/types/comment'
import { sanitizeRichText } from '@/lib/utils'
import { hasMeaningfulText } from '@/utils/textChecker'

export const useTicketComments = () => {
  const comments = ref<TicketComment[]>([])
  const attachmentsByCommentId = ref<Record<string, CommentAttachment[]>>({})
  const isFetching = ref(false)
  const isFetchingAttachments = ref(false)
  const isSubmitting = ref(false)
  const isUpdatingCommentId = ref<string | null>(null)
  const isDeletingCommentId = ref<string | null>(null)
  const isUploadingAttachmentsForCommentId = ref<string | null>(null)
  const isDeletingAttachmentId = ref<string | null>(null)
  const errorMessage = ref<string | null>(null)
  const attachmentErrorMessage = ref<string | null>(null)

  // Fetch comments for a ticket
  const fetchComments = async (ticketId: number) => {
    isFetching.value = true
    errorMessage.value = null
    attachmentErrorMessage.value = null

    try {
      comments.value = await ticketCommentService.getAll(ticketId)

      const commentIds = comments.value.map((comment) => comment.id)
      attachmentsByCommentId.value = {}

      if (commentIds.length > 0) {
        isFetchingAttachments.value = true

        try {
          const attachments = await commentAttachmentService.getForComments(commentIds)
          attachmentsByCommentId.value = attachments.reduce<Record<string, CommentAttachment[]>>(
            (grouped, attachment) => {
              grouped[attachment.commentId] ??= []
              grouped[attachment.commentId]?.push(attachment)
              return grouped
            },
            {},
          )
        } catch (error) {
          attachmentErrorMessage.value =
            error instanceof Error ? error.message : 'Failed to fetch comment images.'
        } finally {
          isFetchingAttachments.value = false
        }
      }
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : 'Failed to fetch comments.'
    } finally {
      isFetching.value = false
    }
  }

  // Submit a new comment
  const addComment = async (
    ticketId: number,
    content: string,
    parentCommentId?: string,
    allowEmptyContent = false,
  ) => {
    if (isSubmitting.value) return null

    const sanitizedContent = sanitizeRichText(content).trim()
    const normalizedContent = hasMeaningfulText(sanitizedContent) ? sanitizedContent : ''

    if (!hasMeaningfulText(normalizedContent) && !allowEmptyContent) {
      errorMessage.value = 'Comment cannot be empty.'
      return null
    }

    if (parentCommentId) {
      const parentComment = comments.value.find((comment) => comment.id === parentCommentId)

      if (!parentComment || parentComment.parentCommentId) {
        errorMessage.value = 'Replies can only be added to top-level comments.'
        return null
      }
    }

    isSubmitting.value = true
    errorMessage.value = null

    try {
      const newComment = await ticketCommentService.create({
        ticketId,
        content: normalizedContent,
        parentCommentId,
        allowEmptyContent,
      })

      comments.value.push(newComment)
      attachmentsByCommentId.value = {
        ...attachmentsByCommentId.value,
        [newComment.id]: [],
      }

      return newComment
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : 'Failed to add comment.'

      return null
    } finally {
      isSubmitting.value = false
    }
  }

  const uploadCommentAttachments = async (
    ticketId: number,
    commentId: string,
    files: File[],
  ): Promise<CommentAttachmentUploadResult | null> => {
    if (isUploadingAttachmentsForCommentId.value) return null

    isUploadingAttachmentsForCommentId.value = commentId
    errorMessage.value = null

    try {
      const result = await commentAttachmentService.upload(ticketId, commentId, files)
      attachmentsByCommentId.value = {
        ...attachmentsByCommentId.value,
        [commentId]: [...(attachmentsByCommentId.value[commentId] ?? []), ...result.attachments],
      }
      return result
    } catch (error) {
      errorMessage.value =
        error instanceof Error ? error.message : 'Failed to upload comment images.'
      return null
    } finally {
      isUploadingAttachmentsForCommentId.value = null
    }
  }

  const deleteCommentAttachment = async (attachment: CommentAttachment): Promise<boolean> => {
    if (isDeletingAttachmentId.value) return false

    isDeletingAttachmentId.value = attachment.id
    errorMessage.value = null

    try {
      await commentAttachmentService.remove(attachment)
      attachmentsByCommentId.value = {
        ...attachmentsByCommentId.value,
        [attachment.commentId]: (attachmentsByCommentId.value[attachment.commentId] ?? []).filter(
          (item) => item.id !== attachment.id,
        ),
      }
      return true
    } catch (error) {
      errorMessage.value =
        error instanceof Error ? error.message : 'Failed to remove comment image.'
      return false
    } finally {
      isDeletingAttachmentId.value = null
    }
  }

  const updateComment = async (commentId: string, content: string) => {
    if (isUpdatingCommentId.value) return null

    const sanitizedContent = sanitizeRichText(content).trim()

    if (!hasMeaningfulText(sanitizedContent)) {
      errorMessage.value = 'Comment cannot be empty.'
      return null
    }

    isUpdatingCommentId.value = commentId
    errorMessage.value = null

    try {
      const updatedComment = await ticketCommentService.update({
        id: commentId,
        content: sanitizedContent,
      })
      const existingCommentIndex = comments.value.findIndex((comment) => comment.id === commentId)

      if (existingCommentIndex !== -1) {
        const existingComment = comments.value[existingCommentIndex]
        if (existingComment) {
          comments.value[existingCommentIndex] = {
            ...existingComment,
            ...updatedComment,
            authorName: existingComment.authorName,
            authorAvatarUrl: existingComment.authorAvatarUrl,
          }
        }
      }

      if (existingCommentIndex !== -1) {
        return comments.value[existingCommentIndex] ?? updatedComment
      }

      return updatedComment
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : 'Failed to update comment.'
      return null
    } finally {
      isUpdatingCommentId.value = null
    }
  }

  const deleteComment = async (commentId: string): Promise<boolean> => {
    if (isDeletingCommentId.value) return false

    isDeletingCommentId.value = commentId
    errorMessage.value = null

    try {
      await ticketCommentService.delete(commentId)
      const deletedCommentIds = new Set([
        commentId,
        ...comments.value
          .filter((comment) => comment.parentCommentId === commentId)
          .map((comment) => comment.id),
      ])
      comments.value = comments.value.filter(
        (comment) => comment.id !== commentId && comment.parentCommentId !== commentId,
      )
      attachmentsByCommentId.value = Object.fromEntries(
        Object.entries(attachmentsByCommentId.value).filter(
          ([attachmentCommentId]) => !deletedCommentIds.has(attachmentCommentId),
        ),
      )
      return true
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : 'Failed to delete comment.'
      return false
    } finally {
      isDeletingCommentId.value = null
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
    fetchComments,
    addComment,
    uploadCommentAttachments,
    deleteCommentAttachment,
    updateComment,
    deleteComment,
  }
}
