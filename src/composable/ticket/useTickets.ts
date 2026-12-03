import { DEFAULT_TICKET_PAGE_SIZE } from '@/constants/ticket'
import { ticketAttachmentService } from '@/services/ticketAttachmentService'
import { ticketService } from '@/services/ticketService'
import type { CreateTicketInput, PaginatedTickets, Ticket, TicketQueryParams } from '@/types/ticket'
import { ref } from 'vue'
import { toast } from 'vue-sonner'

export const useTickets = () => {
  const tickets = ref<Ticket[]>([])
  const deletedTickets = ref<Ticket[]>([])

  //convert isFetching, isCreating, isUpdating, isAssigning to a single isLoading state.
  const isFetching = ref(false)
  const isFetchingDeletedTickets = ref(false)
  const isCreating = ref(false)
  const isUpdating = ref(false)
  const isAssigning = ref(false)
  const isDeletingTicket = ref(false)
  const isRestoringTicket = ref(false)
  const isUpdatingPriority = ref(false)
  const isUpdatingSubject = ref(false)
  const isUpdatingDescription = ref(false)

  const currentPage = ref(1)
  const pageSize = ref(DEFAULT_TICKET_PAGE_SIZE)
  const totalPages = ref(0)
  const totalCount = ref(0)
  const allTicketsCount = ref(0)
  const deletedCurrentPage = ref(1)
  const deletedPageSize = ref(DEFAULT_TICKET_PAGE_SIZE)
  const deletedTotalPages = ref(0)
  const deletedTotalCount = ref(0)
  const allDeletedTicketsCount = ref(0)

  const fetchError = ref<string | null>(null)
  const deletedFetchError = ref<string | null>(null)
  // Reporter information
  const reporterName = ref<string | null>(null)
  const isFetchingReporterName = ref(false)

  let latestFetchRequest = 0
  let latestDeletedFetchRequest = 0
  let currentQuery: TicketQueryParams = {
    searchQuery: '',
    selectedStatus: [],
    selectedPriority: [],
    page: 1,
    pageSize: DEFAULT_TICKET_PAGE_SIZE,
    sortOrder: 'newest',
  }
  let currentDeletedQuery: TicketQueryParams = {
    searchQuery: '',
    selectedStatus: [],
    selectedPriority: [],
    page: 1,
    pageSize: DEFAULT_TICKET_PAGE_SIZE,
    sortOrder: 'newest',
  }
  let currentQueryFetchesAllPages = true
  let preservePaginationStateOnFullFetch = false

  // Convert unknown errors into readable messages
  const getErrorMessage = (error: unknown): string => {
    if (error instanceof Error) {
      return error.message
    }

    return 'Something went wrong. Please try again.'
  }

  const fetchAllAccessibleTickets = async (
    query: TicketQueryParams,
    requestId: number,
  ): Promise<PaginatedTickets | null> => {
    const firstPage = await ticketService.getAll({ ...query, page: 1 })
    if (requestId !== latestFetchRequest) return null

    const allTickets = [...firstPage.tickets]

    for (let nextPage = 2; nextPage <= firstPage.totalPages; nextPage += 1) {
      if (requestId !== latestFetchRequest) return null

      const result = await ticketService.getAll({ ...query, page: nextPage })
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
  ): Promise<{ result: PaginatedTickets; query: TicketQueryParams } | null> => {
    let effectiveQuery = { ...query }
    let result = await ticketService.getAll(effectiveQuery)
    if (requestId !== latestFetchRequest) return null

    while (effectiveQuery.page > result.totalPages) {
      if (requestId !== latestFetchRequest) return null

      if (result.totalPages === 0) {
        effectiveQuery = { ...effectiveQuery, page: 1 }
        result = { ...result, page: 1 }
        break
      }

      effectiveQuery = { ...effectiveQuery, page: result.totalPages }
      result = await ticketService.getAll(effectiveQuery)
      if (requestId !== latestFetchRequest) return null
    }

    return { result, query: effectiveQuery }
  }

  const fetchQuery = async (
    query: TicketQueryParams,
    shouldFetchAllPages: boolean,
    preservePaginationState: boolean,
  ): Promise<void> => {
    const requestId = ++latestFetchRequest

    isFetching.value = true
    fetchError.value = null

    try {
      // await new Promise((resolve) => setTimeout(resolve, 300)) // Simulate 300ms delay for demonstration
      let result: PaginatedTickets

      if (shouldFetchAllPages) {
        const allPagesResult = await fetchAllAccessibleTickets(query, requestId)
        if (!allPagesResult) return
        result = allPagesResult
      } else {
        const paginatedResult = await fetchPaginatedTickets(query, requestId)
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
      fetchError.value = getErrorMessage(err)
      toast.error(fetchError.value)
    } finally {
      if (requestId === latestFetchRequest) {
        isFetching.value = false
      }
    }
  }

  // Fetch one page when params are supplied, or all pages for legacy no-argument calls.
  const fetchTickets = async (params?: TicketQueryParams): Promise<void> => {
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

    await fetchQuery(currentQuery, true, true)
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

  const softDeleteTicket = async (ticketId: number): Promise<boolean> => {
    if (isDeletingTicket.value) return false

    isDeletingTicket.value = true

    try {
      await ticketService.softDelete(ticketId)
      toast.success('Ticket moved to trash.')
      await refreshCurrentQuery()
      return true
    } catch (err: unknown) {
      toast.error(getErrorMessage(err))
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
          } catch (err: unknown) {
            return { ticketId, error: getErrorMessage(err) }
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

  // Fetch ticket reporter
  const fetchReporterName = async (ticketId: number): Promise<void> => {
    isFetchingReporterName.value = true
    reporterName.value = null

    try {
      reporterName.value = await ticketService.getReporterName(ticketId)
    } catch (err: unknown) {
      toast.error(getErrorMessage(err))
    } finally {
      isFetchingReporterName.value = false
    }
  }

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
          // Ticket creation is not transactional with attachment upload.
          // Keep the created ticket in the UI and report the partial failure clearly.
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
      // First update the database
      const updatedTicket = await ticketService.updateStatus(id, status)

      // Then synchronize the state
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

  //Update ticket subject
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

  //Update ticket description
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
    } catch (err: unknown) {
      toast.error(getErrorMessage(err))
      return null
    } finally {
      isAssigning.value = false
    }
  }

  return {
    fetchTickets,
    fetchAllMatchingTickets,
    fetchDeletedTickets,
    tickets,
    deletedTickets,
    addTicket,
    isFetching,
    isFetchingDeletedTickets,
    isCreating,
    isUpdating,
    isUpdatingSubject,
    fetchError,
    updateTicketStatus,
    updateTicketSubject,
    assignTicket,
    isAssigning,
    isUpdatingDescription,
    updateTicketDescription,
    isUpdatingPriority,
    updateTicketPriority,
    softDeleteTicket,
    softDeleteTickets,
    isDeletingTicket,
    restoreTicket,
    isRestoringTicket,
    currentPage,
    pageSize,
    totalPages,
    totalCount,
    allTicketsCount,
    deletedCurrentPage,
    deletedPageSize,
    deletedTotalPages,
    deletedTotalCount,
    allDeletedTicketsCount,
    deletedFetchError,
    reporterName,
    isFetchingReporterName,
    fetchReporterName,
  }
}
