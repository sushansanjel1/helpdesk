// Creates Tickets, Updates [status, subject, priority and description].
import { ticketAttachmentService } from '@/services/ticketAttachmentService'
import { ticketService } from '@/services/ticketService'
import type { CreateTicketInput, Ticket } from '@/types/ticket'
import { getErrorMessage } from '@/utils/errorMessage'
import { ref, type Ref } from 'vue'
import { toast } from 'vue-sonner'

type UseTicketMutationsOptions = {
  tickets: Ref<Ticket[]>
  refreshCurrentQuery: () => Promise<void>
}

export const useTicketMutations = ({ tickets, refreshCurrentQuery }: UseTicketMutationsOptions) => {
  const isCreating = ref(false)
  const isUpdating = ref(false)
  const isUpdatingSubject = ref(false)
  const isUpdatingDescription = ref(false)
  const isUpdatingPriority = ref(false)

  // Create ticket
  const addTicket = async (
    ticket: CreateTicketInput,
    images: File[] = [],
  ): Promise<Ticket | null> => {
    isCreating.value = true

    try {
      const newTicket = await ticketService.create(ticket)

      tickets.value.unshift(newTicket)

      await refreshCurrentQuery()

      if (images.length > 0) {
        try {
          await ticketAttachmentService.upload(newTicket.id, images)
          toast.success('Ticket and images created successfully!')
        } catch (attachmentError: unknown) {
          toast.error(
            `Ticket created, but the images could not be uploaded: ${getErrorMessage(attachmentError)}`,
          )
        }
      } else {
        toast.success('Ticket created successfully!')
      }

      return newTicket
    } catch (err: unknown) {
      toast.error(getErrorMessage(err))
      return null
    } finally {
      isCreating.value = false
    }
  }

  // Update ticket status
  const updateTicketStatus = async (
    id: number,
    status: Ticket['status'],
  ): Promise<Ticket | null> => {
    isUpdating.value = true

    try {
      const updatedTicket = await ticketService.updateStatus(id, status)

      const ticketIndex = tickets.value.findIndex((ticket) => ticket.id === id)

      if (ticketIndex !== -1) {
        tickets.value[ticketIndex] = updatedTicket
      }

      toast.success('Ticket status updated successfully!')
      await refreshCurrentQuery()

      return updatedTicket
    } catch (err: unknown) {
      toast.error(getErrorMessage(err))
      return null
    } finally {
      isUpdating.value = false
    }
  }

  // Update ticket subject
  const updateTicketSubject = async (id: number, subject: string): Promise<Ticket | null> => {
    isUpdatingSubject.value = true

    try {
      const updatedTicket = await ticketService.updateSubject(id, subject)

      const ticketIndex = tickets.value.findIndex((ticket) => ticket.id === id)

      if (ticketIndex !== -1) {
        tickets.value[ticketIndex] = updatedTicket
      }

      toast.success('Ticket subject updated successfully!')
      await refreshCurrentQuery()

      return updatedTicket
    } catch (err: unknown) {
      toast.error(getErrorMessage(err))
      return null
    } finally {
      isUpdatingSubject.value = false
    }
  }

  // Update ticket description
  const updateTicketDescription = async (
    id: number,
    description: string,
  ): Promise<Ticket | null> => {
    isUpdatingDescription.value = true

    try {
      const updatedTicket = await ticketService.updateDescription(id, description)

      const ticketIndex = tickets.value.findIndex((ticket) => ticket.id === id)

      if (ticketIndex !== -1) {
        tickets.value[ticketIndex] = updatedTicket
      }

      toast.success('Ticket description updated successfully!')
      await refreshCurrentQuery()

      return updatedTicket
    } catch (err: unknown) {
      toast.error(getErrorMessage(err))
      return null
    } finally {
      isUpdatingDescription.value = false
    }
  }

  // Update ticket priority
  const updateTicketPriority = async (
    id: number,
    priority: Ticket['priority'],
  ): Promise<Ticket | null> => {
    isUpdatingPriority.value = true

    try {
      const updatedTicket = await ticketService.updatePriority(id, priority)

      const ticketIndex = tickets.value.findIndex((ticket) => ticket.id === id)

      if (ticketIndex !== -1) {
        tickets.value[ticketIndex] = updatedTicket
      }

      toast.success('Ticket priority updated successfully!')
      await refreshCurrentQuery()

      return updatedTicket
    } catch (err: unknown) {
      toast.error(getErrorMessage(err))
      return null
    } finally {
      isUpdatingPriority.value = false
    }
  }

  return {
    isCreating,
    isUpdating,
    isUpdatingSubject,
    isUpdatingDescription,
    isUpdatingPriority,
    addTicket,
    updateTicketStatus,
    updateTicketSubject,
    updateTicketDescription,
    updateTicketPriority,
  }
}
