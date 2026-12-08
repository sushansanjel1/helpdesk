import { ticketService } from '@/services/ticketService'
import type { Ticket } from '@/types/ticket'
import { ref, type Ref } from 'vue'
import { toast } from 'vue-sonner'

type UseTicketAssignmentOptions = {
  tickets: Ref<Ticket[]>
  refreshCurrentQuery: () => Promise<void>
}

export const useTicketAssignment = ({
  tickets,
  refreshCurrentQuery,
}: UseTicketAssignmentOptions) => {
  const isAssigning = ref(false)

  const getErrorMessage = (error: unknown): string => {
    if (error instanceof Error) {
      return error.message
    }

    return 'Something went wrong. Please try again.'
  }

  // Assign or reassign a ticket
  const assignTicket = async (id: number, assigneeId: string | null): Promise<Ticket | null> => {
    isAssigning.value = true

    try {
      const updatedTicket = await ticketService.assignTicket(id, assigneeId)

      const ticketIndex = tickets.value.findIndex((ticket) => ticket.id === id)

      if (ticketIndex !== -1) {
        tickets.value[ticketIndex] = updatedTicket
      }

      toast.success(
        assigneeId === null ? 'Ticket unassigned successfully!' : 'Ticket assigned successfully!',
      )

      await refreshCurrentQuery()

      return updatedTicket
    } catch (error: unknown) {
      toast.error(getErrorMessage(error))
      return null
    } finally {
      isAssigning.value = false
    }
  }

  return {
    assignTicket,
    isAssigning,
  }
}
