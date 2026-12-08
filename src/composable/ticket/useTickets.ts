//Facade
import { useTicketTrash } from './useTicketTrash'
import { useTicketMutations } from './useTicketMutations'
import { useTicketQueries } from './useTicketQueries'
import { useTicketAssignment } from './useTicketAssignment'
import { useTicketSoftDelete } from './useTicketSoftDelete'
import { useTicketReporter } from './useTicketReporter'

export const useTickets = () => {
  const ticketQueries = useTicketQueries()

  const ticketTrash = useTicketTrash(ticketQueries.refreshCurrentQuery)

  const ticketMutations = useTicketMutations({
    tickets: ticketQueries.tickets,
    refreshCurrentQuery: ticketQueries.refreshCurrentQuery,
  })

  const ticketAssignment = useTicketAssignment({
    tickets: ticketQueries.tickets,
    refreshCurrentQuery: ticketQueries.refreshCurrentQuery,
  })

  const ticketSoftDelete = useTicketSoftDelete({
    refreshCurrentQuery: ticketQueries.refreshCurrentQuery,
  })

  const ticketReporter = useTicketReporter()

  return {
    ...ticketQueries,
    ...ticketTrash,
    ...ticketMutations,
    ...ticketSoftDelete,
    ...ticketAssignment,
    ...ticketReporter,
  }
}
