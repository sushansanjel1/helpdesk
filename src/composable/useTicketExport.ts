import { ref } from 'vue'
import { ticketService } from '@/services/ticketService'
import { exportTicketsToCsv } from '@/utils/exportCsv'
import { toast } from 'vue-sonner'
import type { TicketQueryParams } from '@/types/ticket'

export const useTicketExport = () => {
  const isExporting = ref(false)

  const exportAllTickets = async () => {
    if (isExporting.value) return

    isExporting.value = true

    try {
      const exportPageSize = 500

      const params: TicketQueryParams = {
        searchQuery: '',
        selectedStatus: [],
        selectedPriority: [],
        page: 1,
        pageSize: exportPageSize,
        sortOrder: 'newest',
      }

      const firstPage = await ticketService.getAll(params, {
        includeAllTicketsCount: false,
      })

      const allTickets = [...firstPage.tickets]

      for (let page = 2; page <= firstPage.totalPages; page++) {
        const result = await ticketService.getAll(
          { ...params, page },
          { includeAllTicketsCount: false },
        )

        allTickets.push(...result.tickets)
      }

      if (allTickets.length === 0) {
        toast.info('There are no tickets available to export.')
        return
      }

      exportTicketsToCsv(allTickets)

      toast.success(`${allTickets.length} tickets exported successfully.`)
    } catch (error) {
      console.error('Failed to export tickets:', error)
      toast.error('Failed to export tickets. Please try again.')
    } finally {
      isExporting.value = false
    }
  }

  return {
    isExporting,
    exportAllTickets,
  }
}
