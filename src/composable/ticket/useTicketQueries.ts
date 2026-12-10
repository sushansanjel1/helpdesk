//Active ticket fetching, pagination, query tracking, refresh & stale-request protection.
import { DEFAULT_TICKET_CURRENT_PAGE, DEFAULT_TICKET_PAGE_SIZE } from '@/constants/ticket'
import { ticketService } from '@/services/ticketService'
import type { PaginatedTickets, Ticket, TicketQueryParams } from '@/types/ticket'
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import { getErrorMessage } from '@/utils/errorMessage'

export const useTicketQueries = () => {
  const tickets = ref<Ticket[]>([])
  const isFetching = ref(false)
  const currentPage = ref(DEFAULT_TICKET_CURRENT_PAGE)
  const pageSize = ref(DEFAULT_TICKET_PAGE_SIZE)
  const totalPages = ref(0)
  const totalCount = ref(0)
  const allTicketsCount = ref(0)
  const fetchError = ref<string | null>(null)

  let latestFetchRequest = 0
  let activeFetchController: AbortController | null = null

  let currentQuery: TicketQueryParams = {
    searchQuery: '',
    selectedStatus: [],
    selectedPriority: [],
    page: 1,
    pageSize: DEFAULT_TICKET_PAGE_SIZE,
    sortOrder: 'newest',
  }
  let currentQueryFetchesAllPages = true
  let preservePaginationStateOnFullFetch = false

  const fetchAllAccessibleTickets = async (
    query: TicketQueryParams,
    requestId: number,
    includeAllTicketsCount: boolean,
    signal: AbortSignal,
  ): Promise<PaginatedTickets | null> => {
    const firstPage = await ticketService.getAll(
      { ...query, page: 1 },
      { includeAllTicketsCount, signal },
    )
    if (requestId !== latestFetchRequest) return null

    const allTickets = [...firstPage.tickets]

    for (let nextPage = 2; nextPage <= firstPage.totalPages; nextPage += 1) {
      if (requestId !== latestFetchRequest) return null

      const result = await ticketService.getAll(
        { ...query, page: nextPage },
        { includeAllTicketsCount: false, signal },
      )
      if (requestId !== latestFetchRequest) return null

      allTickets.push(...result.tickets)
    }

    return {
      ...firstPage,
      tickets: allTickets,
      page: 1,
      pageSize: Math.max(allTickets.length, DEFAULT_TICKET_PAGE_SIZE),
      totalCount: allTickets.length,
      totalPages: allTickets.length === 0 ? 0 : 1,
    }
  }

  const fetchPaginatedTickets = async (
    query: TicketQueryParams,
    requestId: number,
    signal: AbortSignal,
  ): Promise<{ result: PaginatedTickets; query: TicketQueryParams } | null> => {
    let effectiveQuery = { ...query }
    let result = await ticketService.getAll(effectiveQuery, { signal })
    if (requestId !== latestFetchRequest) return null

    while (effectiveQuery.page > result.totalPages) {
      if (requestId !== latestFetchRequest) return null

      if (result.totalPages === 0) {
        effectiveQuery = { ...effectiveQuery, page: 1 }
        result = { ...result, page: 1 }
        break
      }

      effectiveQuery = { ...effectiveQuery, page: result.totalPages }
      result = await ticketService.getAll(effectiveQuery, { signal })
      if (requestId !== latestFetchRequest) return null
    }

    return { result, query: effectiveQuery }
  }

  const cancelFetch = () => {
    activeFetchController?.abort()
    activeFetchController = null

    latestFetchRequest += 1
    isFetching.value = false
  }

  const fetchQuery = async (
    query: TicketQueryParams,
    shouldFetchAllPages: boolean,
    preservePaginationState: boolean,
    includeAllTicketsCount = true,
  ): Promise<void> => {
    // Cancel the previous fetch operation.
    activeFetchController?.abort()

    // Create a controller for the new fetch operation.
    const controller = new AbortController()
    activeFetchController = controller

    const requestId = ++latestFetchRequest

    isFetching.value = true
    fetchError.value = null

    try {
      // await new Promise((resolve) => setTimeout(resolve, 300)) // Simulate 300ms delay for demonstration
      let result: PaginatedTickets

      if (shouldFetchAllPages) {
        const allPagesResult = await fetchAllAccessibleTickets(
          query,
          requestId,
          includeAllTicketsCount,
          controller.signal,
        )
        if (!allPagesResult) return
        result = allPagesResult
      } else {
        const paginatedResult = await fetchPaginatedTickets(query, requestId, controller.signal)
        if (!paginatedResult) return
        result = paginatedResult.result
        currentQuery = paginatedResult.query
      }

      if (requestId !== latestFetchRequest) return

      tickets.value = result.tickets
      totalCount.value = result.totalCount
      allTicketsCount.value = result.allTicketsCount

      if (preservePaginationState) {
        totalPages.value = Math.ceil(result.totalCount / pageSize.value)
      } else {
        currentPage.value = result.page
        if (shouldFetchAllPages) {
          totalPages.value = Math.ceil(result.totalCount / pageSize.value)
        } else {
          pageSize.value = result.pageSize
          totalPages.value = result.totalPages
        }
      }
    } catch (err: unknown) {
      if (requestId !== latestFetchRequest) return
      if (controller.signal.aborted) return
      const message = getErrorMessage(err)
      fetchError.value = message
      toast.error(message)
    } finally {
      if (requestId === latestFetchRequest) {
        isFetching.value = false

        if (activeFetchController === controller) {
          activeFetchController = null
        }
      }
    }
  }

  // Fetch one page when params are supplied, or all pages for legacy no-argument calls.
  const fetchTickets = async (
    params?: TicketQueryParams,
    options: { includeAllTicketsCount?: boolean } = {},
  ): Promise<void> => {
    if (params) {
      currentQuery = {
        ...params,
        selectedStatus: [...params.selectedStatus],
        selectedPriority: [...params.selectedPriority],
      }
      currentQueryFetchesAllPages = false
    } else {
      currentQueryFetchesAllPages = true
    }

    preservePaginationStateOnFullFetch = false

    await fetchQuery(
      {
        ...currentQuery,
        selectedStatus: [...currentQuery.selectedStatus],
        selectedPriority: [...currentQuery.selectedPriority],
      },
      currentQueryFetchesAllPages,
      preservePaginationStateOnFullFetch,
      options.includeAllTicketsCount,
    )
  }

  const fetchAllMatchingTickets = async (params: TicketQueryParams): Promise<void> => {
    currentQuery = {
      ...params,
      selectedStatus: [...params.selectedStatus],
      selectedPriority: [...params.selectedPriority],
    }
    currentQueryFetchesAllPages = true
    preservePaginationStateOnFullFetch = true

    await fetchQuery(
      {
        ...currentQuery,
        selectedStatus: [...currentQuery.selectedStatus],
        selectedPriority: [...currentQuery.selectedPriority],
      },
      true,
      true,
    )
  }

  const refreshCurrentQuery = async (): Promise<void> => {
    if (currentQueryFetchesAllPages) {
      if (preservePaginationStateOnFullFetch) {
        await fetchAllMatchingTickets(currentQuery)
      } else {
        await fetchTickets()
      }
      return
    }

    await fetchTickets(currentQuery)
  }

  return {
    tickets,
    isFetching,
    currentPage,
    pageSize,
    totalPages,
    totalCount,
    allTicketsCount,
    fetchError,
    fetchTickets,
    fetchAllMatchingTickets,
    refreshCurrentQuery,
    cancelFetch,
  }
}
