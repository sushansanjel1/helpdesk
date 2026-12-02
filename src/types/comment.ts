export type CommentRow = {
  id: string
  ticket_id: number
  user_id: string
  content: string
  parent_comment_id: string | null
  created_at: string
  updated_at: string | null
}

export type CommentAuthorRow = {
  user_id: string
  full_name: string | null
  avatar_url: string | null
}

export type TicketComment = {
  id: string
  ticketId: number
  userId: string
  content: string
  parentCommentId: string | null
  createdAt: string
  updatedAt: string | null
  authorName: string | null
  authorAvatarUrl: string | null
}

export type CreateCommentInput = {
  ticketId: number
  content: string
  parentCommentId?: string | null
  allowEmptyContent?: boolean
}

export type UpdateCommentInput = {
  id: string
  content: string
}

export type CommentAttachment = {
  id: string
  ticketId: number
  commentId: string
  fileName: string
  filePath: string
  fileSize: number
  mimeType: string
  uploadedBy: string
  createdAt: string
  signedUrl: string | null
  urlError: string | null
}

export type CommentAttachmentRow = {
  id: string
  ticket_id: number
  comment_id: string
  file_name: string
  file_path: string
  file_size: number
  mime_type: string
  uploaded_by: string
  created_at: string
}
export type CommentAttachmentUploadResult = {
  attachments: CommentAttachment[]
  failures: { fileName: string; message: string }[]
}

export type CommentThreadState = {
  currentUserId: string | null
  editingCommentId: string | null
  replyingToCommentId: string | null
  isUpdatingCommentId: string | null
  isDeletingCommentId: string | null
  isSubmitting: boolean
  isCommentSubmissionProcessing: boolean
  canSaveEdit: boolean
  canSubmitReply: boolean
  editImageCount: number
  replyImageCount: number
  isFetchingAttachments: boolean
  isUploadingAttachmentsForCommentId: string | null
  isDeletingAttachmentId: string | null
  attachmentsByCommentId: Record<string, CommentAttachment[]>
}
