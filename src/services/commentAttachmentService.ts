import {
  ALLOWED_MIME_TYPES,
  BUCKET_NAME,
  MAX_COMMENT_IMAGE_ATTACHMENTS,
  MAX_FILE_SIZE_BYTES,
} from '@/constants/attachment'
import { supabase } from '@/lib/supabase'
import type {
  CommentAttachment,
  CommentAttachmentRow,
  CommentAttachmentUploadResult,
} from '@/types/comment'
import { getErrorMessage } from '@/utils/errorMessage'
import { getUniqueFileNames } from '@/utils/fileName'

const attachmentColumns =
  'id, ticket_id, comment_id, file_name, file_path, file_size, mime_type, uploaded_by, created_at'

function validateFiles(files: File[]) {
  if (files.length > MAX_COMMENT_IMAGE_ATTACHMENTS) {
    throw new Error(`A comment can have up to ${MAX_COMMENT_IMAGE_ATTACHMENTS} images.`)
  }

  for (const file of files) {
    if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
      throw new Error(`${file.name} has an unsupported image format.`)
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new Error(`${file.name} exceeds 5MB.`)
    }
  }
}

async function mapAttachment(row: CommentAttachmentRow): Promise<CommentAttachment> {
  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .createSignedUrl(row.file_path, 3600)

  return {
    id: row.id,
    ticketId: row.ticket_id,
    commentId: row.comment_id,
    fileName: row.file_name,
    filePath: row.file_path,
    fileSize: row.file_size,
    mimeType: row.mime_type,
    uploadedBy: row.uploaded_by,
    createdAt: row.created_at,
    signedUrl: error ? null : data.signedUrl,
    urlError: error?.message ?? null,
  }
}

export const commentAttachmentService = {
  async getForComments(commentIds: string[]): Promise<CommentAttachment[]> {
    if (commentIds.length === 0) return []

    const { data, error } = await supabase
      .from('comment_attachments')
      .select(attachmentColumns)
      .in('comment_id', commentIds)
      .order('created_at', { ascending: true })

    if (error) {
      throw new Error(`Failed to fetch comment images: ${error.message}`)
    }

    return Promise.all(data.map(mapAttachment))
  },

  async upload(
    ticketId: number,
    commentId: string,
    files: File[],
  ): Promise<CommentAttachmentUploadResult> {
    validateFiles(files)

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError) {
      throw new Error(`Authentication failed: ${userError.message}`)
    }

    if (!user) {
      throw new Error('You must be logged in to upload comment images.')
    }

    const { data: existingAttachments, error: existingAttachmentsError } = await supabase
      .from('comment_attachments')
      .select('file_name')
      .eq('ticket_id', ticketId)
      .eq('comment_id', commentId)

    if (existingAttachmentsError) {
      throw new Error(`Failed to check existing comment image names: ${existingAttachmentsError.message}`)
    }

    const uniqueFileNames = getUniqueFileNames(
      files.map(({ name }) => name),
      existingAttachments.map(({ file_name }) => file_name),
    )
    const result: CommentAttachmentUploadResult = {
      attachments: [],
      failures: [],
    }

    for (const [index, file] of files.entries()) {
      const attachmentName = uniqueFileNames[index]
      if (!attachmentName) {
        throw new Error('Failed to generate unique comment image names.')
      }

      const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
      const fileName = `${crypto.randomUUID()}.${extension}`
      const filePath = `${ticketId}/${commentId}/${user.id}/${fileName}`

      try {
        const { error: uploadError } = await supabase.storage
          .from(BUCKET_NAME)
          .upload(filePath, file, {
            contentType: file.type,
            upsert: false,
          })

        if (uploadError) {
          result.failures.push({ fileName: attachmentName, message: uploadError.message })
          continue
        }

        const { data, error: metadataError } = await supabase
          .from('comment_attachments')
          .insert({
            ticket_id: ticketId,
            comment_id: commentId,
            file_name: attachmentName,
            file_path: filePath,
            file_size: file.size,
            mime_type: file.type,
            uploaded_by: user.id,
          })
          .select(attachmentColumns)
          .single()

        if (metadataError) {
          result.failures.push({
            fileName: attachmentName,
            message: `Image uploaded, but attachment details could not be saved: ${metadataError.message}. The orphaned file will be handled by the cleanup process.`,
          })
          continue
        }

        const attachment = await mapAttachment(data)
        result.attachments.push(attachment)

        if (attachment.urlError) {
          result.failures.push({
            fileName: attachmentName,
            message: `Image was saved, but its preview URL could not be generated: ${attachment.urlError}`,
          })
        }
      } catch (error: unknown) {
        result.failures.push({ fileName: attachmentName, message: getErrorMessage(error) })
      }
    }

    return result
  },

  async remove(attachment: CommentAttachment): Promise<void> {
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser()

    if (userError) {
      throw new Error(`Authentication failed: ${userError.message}`)
    }

    if (!user) {
      throw new Error('You must be logged in to remove comment images.')
    }

    if (attachment.uploadedBy !== user.id) {
      throw new Error('You can only remove images you uploaded.')
    }

    const { data, error } = await supabase
      .from('comment_attachments')
      .delete()
      .eq('id', attachment.id)
      .eq('comment_id', attachment.commentId)
      .eq('uploaded_by', user.id)
      .select('id')
      .maybeSingle()

    if (error) {
      throw new Error(`Failed to remove comment image: ${error.message}`)
    }

    if (!data) {
      throw new Error('Comment image was not found or you do not have permission to remove it.')
    }
  },
}
