//Trash Fetching, pagination, restoration, and deleted-ticket state
import { DEFAULT_TICKET_CURRENT_PAGE, DEFAULT_TICKET_PAGE_SIZE } from '@/constants/ticket'
import { ticketService } from '@/services/ticketService'
import type { Ticket, TicketQueryParams } from '@/types/ticket'
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import { getErrorMessage } from '@/utils/errorMessage'

export const useTicketTrash = (refreshCurrentQuery: () => Promise<void>) => {
  const deletedTickets = ref<Ticket[]>([])
  const isFetchingDeletedTickets = ref(false)
  const isRestoringTicket = ref(false)
  const deletedCurrentPage = ref(DEFAULT_TICKET_CURRENT_PAGE)
  const deletedPageSize = ref(DEFAULT_TICKET_PAGE_SIZE)
  const deletedTotalPages = ref(0)
  const deletedTotalCount = ref(0)
  const allDeletedTicketsCount = ref(0)

  const deletedFetchError = ref<string | null>(null)

  let latestDeletedFetchRequest = 0

  let currentDeletedQuery: TicketQueryParams = {
    searchQuery: '',
    selectedStatus: [],
    selectedPriority: [],
    page: 1,
    pageSize: DEFAULT_TICKET_PAGE_SIZE,
    sortOrder: 'newest',
  }

  const fetchDeletedTickets = async (params?: TicketQueryParams): Promise<void> => {
    if (params) {
      currentDeletedQuery = {
        ...params,
        selectedStatus: [...params.selectedStatus],
        selectedPriority: [...params.selectedPriority],
      }
    }

    let query = {
      ...currentDeletedQuery,
      selectedStatus: [...currentDeletedQuery.selectedStatus],
      selectedPriority: [...currentDeletedQuery.selectedPriority],
    }

    const requestId = ++latestDeletedFetchRequest

    isFetchingDeletedTickets.value = true
    deletedFetchError.value = null

    try {
      let result = await ticketService.getDeleted(query)

      if (requestId !== latestDeletedFetchRequest) return

      while (query.page > result.totalPages) {
        if (requestId !== latestDeletedFetchRequest) return

        if (result.totalPages === 0) {
          query = { ...query, page: 1 }
          result = { ...result, page: 1 }
          break
        }

        query = { ...query, page: result.totalPages }
        result = await ticketService.getDeleted(query)

        if (requestId !== latestDeletedFetchRequest) return
      }

      if (requestId !== latestDeletedFetchRequest) return

      currentDeletedQuery = query
      deletedTickets.value = result.tickets
      deletedCurrentPage.value = result.page
      deletedPageSize.value = result.pageSize
      deletedTotalPages.value = result.totalPages
      deletedTotalCount.value = result.totalCount
      allDeletedTicketsCount.value = result.allTicketsCount
    } catch (err: unknown) {
      if (requestId !== latestDeletedFetchRequest) return

      deletedFetchError.value = getErrorMessage(err)
      toast.error(deletedFetchError.value)
    } finally {
      if (requestId === latestDeletedFetchRequest) {
        isFetchingDeletedTickets.value = false
      }
    }
  }

  const restoreTicket = async (ticketId: number): Promise<boolean> => {
    if (isRestoringTicket.value) return false

    isRestoringTicket.value = true

    try {
      await ticketService.restore(ticketId)

      toast.success('Ticket restored successfully.')

      await refreshCurrentQuery()
      await fetchDeletedTickets()

      return true
    } catch (err: unknown) {
      toast.error(getErrorMessage(err))
      return false
    } finally {
      isRestoringTicket.value = false
    }
  }

  return {
    deletedTickets,
    isFetchingDeletedTickets,
    isRestoringTicket,
    deletedCurrentPage,
    deletedPageSize,
    deletedTotalPages,
    deletedTotalCount,
    allDeletedTicketsCount,
    deletedFetchError,
    fetchDeletedTickets,
    restoreTicket,
  }
}
