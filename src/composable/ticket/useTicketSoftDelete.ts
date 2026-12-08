//Soft delete tickets

import { ticketService } from '@/services/ticketService'
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import { getErrorMessage } from '@/utils/errorMessage'

type UseTicketDeletionOptions = {
  refreshCurrentQuery: () => Promise<void>
}

export const useTicketSoftDelete = ({ refreshCurrentQuery }: UseTicketDeletionOptions) => {
  const isDeletingTicket = ref(false)

  const softDeleteTicket = async (ticketId: number): Promise<boolean> => {
    if (isDeletingTicket.value) return false

    isDeletingTicket.value = true

    try {
      await ticketService.softDelete(ticketId)
      toast.success('Ticket moved to trash.')
      await refreshCurrentQuery()
      return true
    } catch (error: unknown) {
      toast.error(getErrorMessage(error))
      return false
    } finally {
      isDeletingTicket.value = false
    }
  }

  const softDeleteTickets = async (ticketIds: number[]): Promise<void> => {
    const uniqueTicketIds = [...new Set(ticketIds)]

    if (uniqueTicketIds.length === 0) return

    if (isDeletingTicket.value) {
      toast.error('A ticket deletion is already in progress.')
      return
    }

    isDeletingTicket.value = true

    try {
      const results = await Promise.all(
        uniqueTicketIds.map(async (ticketId) => {
          try {
            await ticketService.softDelete(ticketId)
            return { ticketId, error: null }
          } catch (error: unknown) {
            return {
              ticketId,
              error: getErrorMessage(error),
            }
          }
        }),
      )

      const deletedTicketIds = results
        .filter((result) => result.error === null)
        .map((result) => result.ticketId)

      const failures = results
        .filter((result) => result.error !== null)
        .map((result) => `#${result.ticketId}: ${result.error}`)

      if (deletedTicketIds.length > 0) {
        const count = deletedTicketIds.length

        toast.success(`${count} ${count === 1 ? 'ticket' : 'tickets'} moved to Trash.`)

        await refreshCurrentQuery()
      }

      if (failures.length > 0) {
        toast.error(`Could not move selected tickets to Trash: ${failures.join('; ')}`)
      }
    } finally {
      isDeletingTicket.value = false
    }
  }

  return {
    isDeletingTicket,
    softDeleteTicket,
    softDeleteTickets,
  }
}
