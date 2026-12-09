import { ticketService } from '@/services/ticketService'
import type { Ticket } from '@/types/ticket'
import { getErrorMessage } from '@/utils/errorMessage'
import { ref } from 'vue'
import { toast } from 'vue-sonner'

export const useTicketAssignment = () => {
  const isAssigning = ref(false)

  // Assign or reassign a ticket
  const assignTicket = async (id: number, assigneeId: string | null): Promise<Ticket | null> => {
    if (isAssigning.value) return null

    isAssigning.value = true

    try {
      const updatedTicket = await ticketService.assignTicket(id, assigneeId)

      toast.success(
        assigneeId === null ? 'Ticket unassigned successfully!' : 'Ticket assigned successfully!',
      )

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
