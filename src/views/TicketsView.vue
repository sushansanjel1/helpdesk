<script setup lang="ts">
import TicketKanbanSkeleton from '@/components/skeleton/TicketKanbanSkeleton.vue'
import TicketTableSkeleton from '@/components/skeleton/TicketTableSkeleton.vue'
import CreateTicketModal from '@/components/tickets/CreateTicketModal.vue'
import TicketFilters from '@/components/tickets/TicketFilters.vue'
import TicketKanbanBoard from '@/components/tickets/TicketKanbanBoard.vue'
import TicketTable from '@/components/tickets/TicketTable.vue'
import {
  NativeSelect,
  NativeSelectOption,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui'
import { useTicketMutations, useTicketQueries, useTicketSoftDelete } from '@/composable'
import { useTicketExport } from '@/composable/useTicketExport'
import { useAuthStore } from '@/stores/auth'
import type { CreateTicketInput, Ticket, TicketQueryParams, ViewMode } from '@/types/ticket'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

// Stores and composables
const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

const { addTicket, updateTicketStatus } = useTicketMutations()

const {
  refreshCurrentQuery,
  fetchTickets,
  fetchAllMatchingTickets,
  isFetching,
  currentPage,
  pageSize,
  totalPages,
  totalCount,
  allTicketsCount,
  tickets,
  cancelFetch,
} = useTicketQueries()

const { isDeletingTicket, softDeleteTickets } = useTicketSoftDelete()

const { exportAllTickets, isExporting } = useTicketExport()

const handleKanbanStatusUpdate = async (
  id: number,
  status: Ticket['status'],
): Promise<Ticket | null> => {
  const updatedTicket = await updateTicketStatus(id, status)

  if (!updatedTicket) return null

  // Update the shared reactive ticket collection
  tickets.value = tickets.value.map((ticket) => (ticket.id === id ? updatedTicket : ticket))

  return updatedTicket
}

const viewMode = computed<ViewMode>(() => (route.query.view === 'table' ? 'table' : 'kanban'))

// Customers always use the table.
// Admin (CSR) and Manager can switch between views.
const activeView = computed<ViewMode>(() => {
  return authStore.canManageTickets ? viewMode.value : 'table'
})

const canDeleteTicket = (ticket: Ticket) => {
  const currentUserId = authStore.profile?.id

  if (authStore.isManager) return true
  if (currentUserId == null) return false

  return (
    (authStore.isAdmin && ticket.assigneeId === currentUserId) ||
    (authStore.isCustomer && ticket.userId === currentUserId)
  )
}

const handleBulkDelete = async (ticketIds: number[]) => {
  const deleted = await softDeleteTickets(ticketIds)

  if (!deleted) return

  await refreshCurrentQuery()
}
const setViewMode = (mode: ViewMode) => {
  if (!authStore.canManageTickets || mode === viewMode.value) return

  const query = { ...route.query }
  if (mode === 'table') {
    query.view = 'table'
  } else {
    delete query.view
  }

  void router.replace({ query })
}

// Filter values
const searchQuery = ref('')
const debouncedSearchQuery = ref('')
const selectedStatus = ref<Ticket['status'][]>([])
const selectedPriority = ref<Ticket['priority'][]>([])
const sortOrder = ref<TicketQueryParams['sortOrder']>('newest')
let searchDebounceTimer: ReturnType<typeof setTimeout> | undefined

// Ticket creation
const handleSaveTicket = async (
  ticket: CreateTicketInput,
  images: File[],
): Promise<Ticket | null> => {
  const created = await addTicket(ticket, images)
  if (created) await refreshCurrentQuery()
  return created
}

// Receive filter changes
const handleFilterChange = (filters: {
  searchQuery: string
  selectedStatus: string[]
  selectedPriority: string[]
}) => {
  const searchChanged = searchQuery.value !== filters.searchQuery
  const statusChanged =
    JSON.stringify(selectedStatus.value) !== JSON.stringify(filters.selectedStatus)
  const priorityChanged =
    JSON.stringify(selectedPriority.value) !== JSON.stringify(filters.selectedPriority)

  if (searchChanged || statusChanged || priorityChanged) {
    currentPage.value = 1
  }

  if (searchChanged) {
    searchQuery.value = filters.searchQuery

    if (searchDebounceTimer !== undefined) {
      clearTimeout(searchDebounceTimer)
    }

    searchDebounceTimer = setTimeout(() => {
      searchDebounceTimer = undefined
      debouncedSearchQuery.value = searchQuery.value
    }, 300)
  }

  if (statusChanged) {
    selectedStatus.value = filters.selectedStatus.filter(
      (status): status is Ticket['status'] =>
        status === 'open' ||
        status === 'in-progress' ||
        status === 'resolved' ||
        status === 'closed',
    )
  }

  if (priorityChanged) {
    selectedPriority.value = filters.selectedPriority
  }
}

const currentQuery = computed<TicketQueryParams>(() => ({
  searchQuery: debouncedSearchQuery.value.trim(),
  selectedStatus: activeView.value === 'table' ? selectedStatus.value : [],
  selectedPriority: selectedPriority.value,
  page: currentPage.value,
  pageSize: pageSize.value,
  sortOrder: sortOrder.value,
}))

const currentQueryKey = computed(() => JSON.stringify([currentQuery.value, activeView.value]))
const nonSearchQueryKey = computed(() =>
  JSON.stringify({
    view: activeView.value,
    selectedStatus: currentQuery.value.selectedStatus,
    selectedPriority: currentQuery.value.selectedPriority,
    pageSize: pageSize.value,
    sortOrder: sortOrder.value,
  }),
)
let lastNonSearchQueryKey = ''

const displayedStart = computed(() =>
  totalCount.value === 0 ? 0 : (currentPage.value - 1) * pageSize.value + 1,
)
const displayedEnd = computed(() => Math.min(currentPage.value * pageSize.value, totalCount.value))

const goToPage = (page: number) => {
  if (page < 1 || page > totalPages.value || page === currentPage.value) return
  currentPage.value = page
}

const handlePageSizeChange = (event: Event) => {
  const target = event.target
  if (!(target instanceof HTMLSelectElement)) return

  const newPageSize = Number(target.value)
  if (![10, 20, 50].includes(newPageSize) || newPageSize === pageSize.value) return

  currentPage.value = 1
  pageSize.value = newPageSize
}

watch(
  currentQueryKey,
  () => {
    const nextNonSearchQueryKey = nonSearchQueryKey.value
    if (searchDebounceTimer !== undefined && nextNonSearchQueryKey === lastNonSearchQueryKey) {
      return
    }

    lastNonSearchQueryKey = nextNonSearchQueryKey

    if (activeView.value === 'kanban') {
      void fetchAllMatchingTickets(currentQuery.value)
    } else {
      void fetchTickets(currentQuery.value)
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  if (searchDebounceTimer !== undefined) {
    clearTimeout(searchDebounceTimer)
  }

  cancelFetch()
})
</script>

<template>
  <main class="min-h-screen bg-white px-4 pb-10 pt-5 sm:px-6 lg:px-8 lg:pt-8">
    <div class="mx-auto max-w-7xl space-y-8">
      <!-- Page Header -->
      <header
        class="sticky top-25 z-20 flex flex-col gap-4 bg-white/95 py-3 backdrop-blur sm:flex-row sm:items-center sm:justify-between lg:top-9"
      >
        <div class="space-y-1">
          <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Tickets</h1>

          <p class="text-sm text-slate-500">
            Manage and track your support requests.

            <span class="font-medium text-slate-700">
              {{ allTicketsCount }}
              {{ allTicketsCount === 1 ? 'ticket' : 'tickets' }} in total
            </span>
          </p>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-3">
          <!-- View Toggle: Admin and Manager only -->
          <div
            v-if="authStore.canManageTickets"
            class="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1"
            role="group"
            aria-label="Choose ticket view"
          >
            <button
              type="button"
              @click="setViewMode('kanban')"
              :aria-pressed="activeView === 'kanban'"
              :class="
                activeView === 'kanban'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              "
              class="rounded-md px-4 py-2 text-sm font-medium transition"
            >
              Kanban
            </button>

            <button
              type="button"
              @click="setViewMode('table')"
              :aria-pressed="activeView === 'table'"
              :class="
                activeView === 'table'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              "
              class="rounded-md px-4 py-2 text-sm font-medium transition"
            >
              Table
            </button>
          </div>

          <CreateTicketModal :save-ticket="handleSaveTicket" />
        </div>
      </header>

      <!-- Search and Filters -->
      <section class="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <TicketFilters
          :filtered-count="totalCount"
          :total-count="allTicketsCount"
          :show-status-filter="activeView === 'table'"
          @filter-change="handleFilterChange"
        />
      </section>

      <!-- Kanban Board -->
      <!-- Kanban Loading Skeleton -->
      <TicketKanbanSkeleton v-if="activeView === 'kanban' && isFetching" />

      <!-- Actual Kanban Board -->
      <TicketKanbanBoard
        v-else-if="activeView === 'kanban'"
        :tickets="tickets"
        :update-ticket-status="handleKanbanStatusUpdate"
      />

      <!-- Table View Loading Skeleton -->
      <TicketTableSkeleton
        v-else-if="isFetching"
        title="All Tickets"
        description="Manage and track your support requests."
        :rows="8"
      />

      <!-- Table View -->
      <div v-else class="space-y-4">
        <TicketTable
          :tickets="tickets"
          title="All Tickets"
          description="Manage and track your support requests."
          show-bulk-actions
          :is-deleting-selected="isDeletingTicket"
          :can-delete-ticket="canDeleteTicket"
          @bulk-delete="handleBulkDelete"
          :show-export-button="true"
          :is-exporting="isExporting"
          @export-all="exportAllTickets"
        />

        <div
          class="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div
            class="flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:gap-5"
          >
            <p>Showing {{ displayedStart }}–{{ displayedEnd }} of {{ totalCount }} tickets</p>

            <label class="flex items-center gap-2">
              <span>Per page</span>
              <NativeSelect
                :model-value="String(pageSize)"
                class="w-20"
                aria-label="Tickets per page"
                @change="handlePageSizeChange"
              >
                <NativeSelectOption value="10">10</NativeSelectOption>
                <NativeSelectOption value="20">20</NativeSelectOption>
                <NativeSelectOption value="50">50</NativeSelectOption>
              </NativeSelect>
            </label>
          </div>

          <Pagination
            :page="currentPage"
            :items-per-page="pageSize"
            :total="totalCount"
            :sibling-count="1"
            show-edges
            aria-label="Ticket pages"
            class="mx-0 w-auto justify-center sm:justify-end"
            @update:page="goToPage"
          >
            <PaginationContent v-slot="{ items }">
              <PaginationPrevious />
              <template v-for="(item, index) in items" :key="index">
                <PaginationItem
                  v-if="item.type === 'page'"
                  :value="item.value"
                  :is-active="item.value === currentPage"
                  :aria-label="`Page ${item.value}`"
                >
                  {{ item.value }}
                </PaginationItem>
                <PaginationEllipsis v-else :index="index" />
              </template>
              <PaginationNext />
            </PaginationContent>
          </Pagination>
        </div>
      </div>
    </div>
  </main>
</template>
