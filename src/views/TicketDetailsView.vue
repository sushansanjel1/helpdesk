<script lang="ts" setup>
import TicketComments from '@/components/tickets/comments/TicketComments.vue'
import TicketDeleteDialog from '@/components/tickets/details/TicketDeleteDialog.vue'
import TicketDescription from '@/components/tickets/details/TicketDescription.vue'
import TicketDetailsSidebar from '@/components/tickets/details/TicketDetailsSidebar.vue'
import TicketHeader from '@/components/tickets/details/TicketHeader.vue'
import TicketImageUpload from '@/components/tickets/details/TicketImageUpload.vue'
import {
  useTicketAssignment,
  useTicketMutations,
  useTicketReporter,
  useTicketSoftDelete,
} from '@/composable'
import { useCsrs } from '@/composable/profile'
import { MAX_TICKET_IMAGE_ATTACHMENTS } from '@/constants/ticket'
import { ticketAttachmentService, type TicketAttachment } from '@/services/ticketAttachmentService'
import { ticketService } from '@/services/ticketService'
import { useAuthStore } from '@/stores/auth'
import type { Ticket } from '@/types/ticket'
import { getAvailableStatusActions } from '@/utils/ticketStatus'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const { assignTicket, isAssigning } = useTicketAssignment()

const {
  isUpdating,
  isUpdatingDescription,
  isUpdatingPriority,
  isUpdatingSubject,
  updateTicketStatus,
  updateTicketDescription,
  updateTicketPriority,
  updateTicketSubject,
} = useTicketMutations()

const { reporterName, isFetchingReporterName, fetchReporterName } = useTicketReporter()
const { softDeleteTicket, isDeletingTicket } = useTicketSoftDelete()

const isDeleteDialogOpen = ref(false)

const descriptionEditor = ref<{
  closeEditor: () => void
} | null>(null)

const { csrs, isFetchingCsrs, fetchCsrs } = useCsrs()

// Fetch ticket using its public UUID from the URL
const publicId = computed(() => {
  const value = route.params.publicId
  return typeof value === 'string' ? value : ''
})

const ticket = ref<Ticket | null>(null)
const isFetching = ref(false)
const fetchError = ref<string | null>(null)

let latestTicketRequest = 0

const fetchTicket = async () => {
  const requestId = ++latestTicketRequest
  const id = publicId.value

  ticket.value = null

  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

  if (!uuidRegex.test(id)) {
    fetchError.value = 'Invalid ticket URL.'
    isFetching.value = false
    return
  }

  isFetching.value = true
  fetchError.value = null

  try {
    const result = await ticketService.getByPublicId(id)

    if (requestId !== latestTicketRequest) return

    ticket.value = result
  } catch (error: unknown) {
    if (requestId !== latestTicketRequest) return

    fetchError.value = error instanceof Error ? error.message : 'Failed to fetch ticket.'
  } finally {
    if (requestId === latestTicketRequest) {
      isFetching.value = false
    }
  }
}
watch(publicId, fetchTicket, { immediate: true })

const attachments = ref<TicketAttachment[]>([])
const isFetchingAttachments = ref(false)
const attachmentError = ref<string | null>(null)
const selectedAttachmentFiles = ref<File[]>([])
const isUploadingAttachments = ref(false)
const deletingAttachmentId = ref<string | null>(null)
const downloadingAttachmentIds = ref(new Set<string>())

const fetchAttachments = async (id: number) => {
  isFetchingAttachments.value = true
  attachmentError.value = null
  attachments.value = []

  try {
    attachments.value = await ticketAttachmentService.getForTicket(id)
  } catch (error: unknown) {
    attachmentError.value =
      error instanceof Error ? error.message : 'Failed to load ticket attachments.'
  } finally {
    isFetchingAttachments.value = false
  }
}

const handleAttachmentUpload = async (files: File[]) => {
  if (!ticket.value || isUploadingAttachments.value || isFetchingAttachments.value) return

  if (attachmentError.value) {
    toast.error('Unable to verify the current image count. Please try again.')
    return
  }

  if (attachments.value.length + files.length > MAX_TICKET_IMAGE_ATTACHMENTS) {
    toast.error(`A ticket can have up to ${MAX_TICKET_IMAGE_ATTACHMENTS} images.`)
    return
  }

  isUploadingAttachments.value = true

  try {
    await ticketAttachmentService.upload(ticket.value.id, files)
    selectedAttachmentFiles.value = []
    await fetchAttachments(ticket.value.id)
    toast.success('Image uploaded successfully.')
  } catch (error: unknown) {
    toast.error(error instanceof Error ? error.message : 'Failed to upload ticket image.')
  } finally {
    isUploadingAttachments.value = false
  }
}

const handleAttachmentRemove = async (attachment: TicketAttachment) => {
  if (deletingAttachmentId.value) return

  deletingAttachmentId.value = attachment.id

  try {
    await ticketAttachmentService.remove(attachment)
    await fetchAttachments(attachment.ticket_id)
    toast.success('Image removed successfully.')
  } catch (error: unknown) {
    toast.error(error instanceof Error ? error.message : 'Failed to remove ticket image.')
  } finally {
    deletingAttachmentId.value = null
  }
}

const handleAttachmentDownload = async (attachment: TicketAttachment) => {
  if (downloadingAttachmentIds.value.has(attachment.id)) return

  downloadingAttachmentIds.value = new Set(downloadingAttachmentIds.value).add(attachment.id)

  try {
    const file = await ticketAttachmentService.download(attachment)
    const url = URL.createObjectURL(file)
    const downloadLink = document.createElement('a')

    downloadLink.href = url
    downloadLink.download = attachment.file_name
    downloadLink.style.display = 'none'
    document.body.append(downloadLink)
    downloadLink.click()
    downloadLink.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)

    toast.success('Image downloaded successfully.')
  } catch (error: unknown) {
    toast.error(error instanceof Error ? error.message : 'Failed to download ticket image.')
  } finally {
    const remainingDownloads = new Set(downloadingAttachmentIds.value)
    remainingDownloads.delete(attachment.id)
    downloadingAttachmentIds.value = remainingDownloads
  }
}

watch(
  () => ticket.value?.id,
  (ticketId) => {
    if (ticketId !== undefined) {
      fetchAttachments(ticketId)
    } else {
      attachments.value = []
    }
  },
  { immediate: true },
)

const selectedCsrId = ref('')

//Keep the selected CSR synchronized with the ticket
watch(
  ticket,
  (currentTicket) => {
    selectedCsrId.value = currentTicket?.assigneeId ?? ''
  },
  { immediate: true },
)

watch(
  ticket,
  (currentTicket, previousTicket) => {
    if (currentTicket && currentTicket.id !== previousTicket?.id) {
      fetchReporterName(currentTicket.id)
    }
  },
  { immediate: true },
)

// Assign, reassign, or unassign a ticket
const handleAssignment = async (assigneeId: string | null) => {
  if (!ticket.value) return

  const currentTicket = ticket.value

  const updatedTicket = await assignTicket(currentTicket.id, assigneeId)

  if (updatedTicket) {
    ticket.value = updatedTicket
    selectedCsrId.value = updatedTicket.assigneeId ?? ''
  } else {
    // Restore the previous selection if the request fails
    selectedCsrId.value = currentTicket.assigneeId ?? ''
  }
}

const availableActions = computed(() => {
  if (!ticket.value || !authStore.canManageTickets) return []

  return getAvailableStatusActions(ticket.value.status)
})

// Update ticket status
const handleStatusChange = async (status: Ticket['status']) => {
  if (!ticket.value) return

  const updated = await updateTicketStatus(ticket.value.id, status)

  if (updated) ticket.value = updated
}

// Update ticket priority
const handlePriorityChange = async (priority: Ticket['priority']) => {
  if (!ticket.value) return

  const updated = await updateTicketPriority(ticket.value.id, priority)

  if (updated) ticket.value = updated
}

// Update ticket subject
const handleSubjectSave = async (subject: string) => {
  if (!ticket.value) return

  const updated = await updateTicketSubject(ticket.value.id, subject)

  if (updated) ticket.value = updated
}

// Update ticket description
const handleDescriptionSave = async (description: string) => {
  if (!ticket.value) return

  const updatedTicket = await updateTicketDescription(ticket.value.id, description)

  if (updatedTicket) {
    ticket.value = updatedTicket
    descriptionEditor.value?.closeEditor()
  }
}
const handleTicketDelete = async () => {
  if (!ticket.value || isDeletingTicket.value) return

  const deleted = await softDeleteTicket(ticket.value.id)
  if (!deleted) return

  isDeleteDialogOpen.value = false
  await router.push({ name: 'tickets' })
}

watch(
  () => authStore.isManager,
  (isManager) => {
    if (isManager) void fetchCsrs()
  },
  { immediate: true },
)
</script>
<template>
  <main class="min-h-screen bg-background px-4 py-6 sm:px-6 lg:px-8">
    <div class="mx-auto max-w-7xl space-y-6">
      <!-- Loading and error states -->
      <div v-if="isFetching" class="py-12 text-center text-muted-foreground">
        Loading ticket details...
      </div>

      <div
        v-else-if="fetchError"
        class="rounded-lg border border-destructive/30 p-5 text-sm text-destructive"
      >
        {{ fetchError }}
      </div>

      <div v-else-if="!ticket" class="py-12 text-center text-muted-foreground">
        Ticket not found.
      </div>

      <!-- Ticket details layout -->
      <div v-else class="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <!-- Main content -->
        <div class="min-w-0 space-y-8">
          <!-- Ticket header -->
          <TicketHeader
            class="sticky top-29 z-20 bg-background lg:top-13"
            :ticket="ticket"
            :is-saving="isUpdatingSubject"
            @save="handleSubjectSave"
          />

          <!-- Description -->
          <TicketDescription
            ref="descriptionEditor"
            :description="ticket.description"
            :is-saving="isUpdatingDescription"
            @save="handleDescriptionSave"
          >
            <TicketImageUpload
              v-model:files="selectedAttachmentFiles"
              :attachments="attachments"
              :is-loading="isFetchingAttachments"
              :error="attachmentError"
              :is-uploading="isUploadingAttachments"
              :current-user-id="authStore.profile?.id ?? null"
              :deleting-attachment-id="deletingAttachmentId"
              :downloading-attachment-ids="downloadingAttachmentIds"
              @upload="handleAttachmentUpload"
              @remove="handleAttachmentRemove"
              @download="handleAttachmentDownload"
            />
          </TicketDescription>

          <TicketComments :ticket-id="ticket.id" />
        </div>

        <!-- Right sidebar -->
        <div class="min-w-0 lg:sticky lg:top-13 lg:self-start">
          <TicketDetailsSidebar
            :ticket="ticket"
            :csrs="csrs"
            :is-manager="authStore.isManager"
            :is-admin="authStore.isAdmin"
            :is-customer="authStore.isCustomer"
            :current-user-id="authStore.profile?.id ?? null"
            :can-manage-tickets="authStore.canManageTickets"
            :is-fetching-csrs="isFetchingCsrs"
            :is-assigning="isAssigning"
            :is-deleting-ticket="isDeletingTicket"
            :is-updating="isUpdating"
            :is-updating-priority="isUpdatingPriority"
            :available-actions="availableActions"
            :selected-csr-id="selectedCsrId"
            @update:selected-csr-id="selectedCsrId = $event"
            @status-change="handleStatusChange"
            @priority-change="handlePriorityChange"
            @assign="handleAssignment"
            @delete="isDeleteDialogOpen = true"
            :reporter-name="reporterName"
            :is-fetching-reporter-name="isFetchingReporterName"
          />
        </div>
      </div>
    </div>

    <TicketDeleteDialog
      v-model:open="isDeleteDialogOpen"
      :ticket="ticket ?? null"
      :is-deleting="isDeletingTicket"
      @confirm="handleTicketDelete"
      @dismiss="isDeleteDialogOpen = false"
    />
  </main>
</template>
