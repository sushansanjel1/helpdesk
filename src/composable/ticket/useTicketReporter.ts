import { ticketService } from '@/services/ticketService'
import { ref } from 'vue'
import { toast } from 'vue-sonner'

export const useTicketReporter = () => {
  const reporterName = ref<string | null>(null)
  const isFetchingReporterName = ref(false)

  const getErrorMessage = (error: unknown): string => {
    if (error instanceof Error) {
      return error.message
    }

    return 'Something went wrong. Please try again.'
  }

  const fetchReporterName = async (ticketId: number): Promise<void> => {
    isFetchingReporterName.value = true
    reporterName.value = null

    try {
      reporterName.value = await ticketService.getReporterName(ticketId)
    } catch (error: unknown) {
      toast.error(getErrorMessage(error))
    } finally {
      isFetchingReporterName.value = false
    }
  }

  return {
    reporterName,
    isFetchingReporterName,
    fetchReporterName,
  }
}
