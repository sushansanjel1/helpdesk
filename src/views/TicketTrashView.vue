<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { AlertCircle, LoaderCircle, RotateCcw } from 'lucide-vue-next'
import {
  Badge,
  Button,
  NativeSelect,
  NativeSelectOption,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui'
import type { Ticket, TicketQueryParams } from '@/types/ticket'
import { getPriorityStyles } from '@/utils/priorityStyles'
import { formatExactTimestamp } from '@/utils/formatRelativeTime'
import { useTicketTrash } from '@/composable'

const {
  deletedTickets,
  fetchDeletedTickets,
  isFetchingDeletedTickets,
  deletedFetchError,
  deletedCurrentPage,
  deletedPageSize,
  deletedTotalPages,
  deletedTotalCount,
  allDeletedTicketsCount,
  restoreTicket,
  isRestoringTicket,
} = useTicketTrash()

const displayedStart = computed(() =>
  deletedTotalCount.value === 0 ? 0 : (deletedCurrentPage.value - 1) * deletedPageSize.value + 1,
)
const displayedEnd = computed(() =>
  Math.min(deletedCurrentPage.value * deletedPageSize.value, deletedTotalCount.value),
)

const createQuery = (page: number, pageSize: number): TicketQueryParams => ({
  searchQuery: '',
  selectedStatus: [],
  selectedPriority: [],
  page,
  pageSize,
  sortOrder: 'newest',
})

const goToPage = (page: number) => {
  if (
    page < 1 ||
    page > deletedTotalPages.value ||
    page === deletedCurrentPage.value ||
    isFetchingDeletedTickets.value
  ) {
    return
  }

  void fetchDeletedTickets(createQuery(page, deletedPageSize.value))
}

const handlePageSizeChange = (event: Event) => {
  const target = event.target
  if (!(target instanceof HTMLSelectElement)) return

  const nextPageSize = Number(target.value)
  if (![10, 20, 50].includes(nextPageSize) || nextPageSize === deletedPageSize.value) return

  void fetchDeletedTickets(createQuery(1, nextPageSize))
}

//To refresh trash only after successful restoration.
const handleRestore = async (ticket: Ticket) => {
  if (isRestoringTicket.value) return

  const restored = await restoreTicket(ticket.id)

  if (!restored) return

  await fetchDeletedTickets()
}

const formatDeletedAt = (deletedAt: string | null): string => formatExactTimestamp(deletedAt) || '—'

const getStatusVariant = (status: Ticket['status']) => {
  switch (status) {
    case 'open':
      return 'secondary'
    case 'in-progress':
      return 'default'
    case 'resolved':
      return 'outline'
    case 'closed':
      return 'secondary'
  }
}

onMounted(() => {
  void fetchDeletedTickets()
})
</script>

<template>
  <main class="min-h-screen bg-white px-4 pb-10 pt-5 sm:px-6 lg:px-8 lg:pt-8">
    <div class="mx-auto max-w-7xl space-y-6">
      <header class="space-y-1">
        <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Trash</h1>
        <p class="text-sm text-slate-500">
          Deleted tickets can be restored by a manager.
          <span class="font-medium text-slate-700">
            {{ allDeletedTicketsCount }}
            {{ allDeletedTicketsCount === 1 ? 'ticket' : 'tickets' }} in Trash
          </span>
        </p>
      </header>

      <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-col gap-1 border-b border-slate-100 px-5 py-5 sm:px-6">
          <h2 class="text-lg font-semibold tracking-tight text-slate-900">Deleted tickets</h2>
          <p class="text-sm text-slate-500">
            Restore a ticket to return it to the active ticket list.
          </p>
        </div>

        <div
          v-if="isFetchingDeletedTickets"
          class="flex min-h-56 items-center justify-center gap-2 text-sm text-slate-500"
          role="status"
        >
          <LoaderCircle class="size-5 animate-spin" aria-hidden="true" />
          Loading deleted tickets…
        </div>

        <div
          v-else-if="deletedFetchError"
          class="m-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          <AlertCircle class="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <p class="font-medium">Unable to load Trash</p>
            <p class="mt-1">{{ deletedFetchError }}</p>
            <Button class="mt-3" variant="outline" size="sm" @click="fetchDeletedTickets()">
              Try again
            </Button>
          </div>
        </div>

        <template v-else>
          <div class="overflow-x-auto bg-slate-100/80 p-3 sm:p-4">
            <Table class="min-w-190 border-separate border-spacing-y-2">
              <TableHeader>
                <TableRow class="border-0 hover:bg-transparent">
                  <TableHead
                    class="rounded-l-lg bg-slate-100 px-5 py-4 text-xs font-medium uppercase tracking-wide text-slate-600"
                  >
                    ID
                  </TableHead>
                  <TableHead
                    class="bg-slate-100 px-5 py-4 text-xs font-medium uppercase tracking-wide text-slate-600"
                  >
                    Subject
                  </TableHead>
                  <TableHead
                    class="bg-slate-100 px-5 py-4 text-xs font-medium uppercase tracking-wide text-slate-600"
                  >
                    Priority
                  </TableHead>
                  <TableHead
                    class="bg-slate-100 px-5 py-4 text-xs font-medium uppercase tracking-wide text-slate-600"
                  >
                    Status
                  </TableHead>
                  <TableHead
                    class="bg-slate-100 px-5 py-4 text-xs font-medium uppercase tracking-wide text-slate-600"
                  >
                    Deleted
                  </TableHead>
                  <TableHead
                    class="rounded-r-lg bg-slate-100 px-5 py-4 text-right text-xs font-medium uppercase tracking-wide text-slate-600"
                  >
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                <TableRow
                  v-for="ticket in deletedTickets"
                  :key="ticket.id"
                  class="border-0 bg-white transition-colors hover:bg-slate-50"
                >
                  <TableCell class="px-5 py-4 font-medium tabular-nums text-slate-500">
                    #{{ ticket.id }}
                  </TableCell>
                  <TableCell class="max-w-80 truncate px-5 py-4 font-medium text-slate-700">
                    {{ ticket.subject }}
                  </TableCell>
                  <TableCell class="px-5 py-4">
                    <Badge
                      variant="outline"
                      :class="['border-transparent capitalize', getPriorityStyles(ticket.priority)]"
                    >
                      {{ ticket.priority }}
                    </Badge>
                  </TableCell>
                  <TableCell class="px-5 py-4">
                    <Badge :variant="getStatusVariant(ticket.status)" class="capitalize">
                      {{ ticket.status.replace('-', ' ') }}
                    </Badge>
                  </TableCell>
                  <TableCell class="px-5 py-4 text-sm text-slate-600">
                    {{ formatDeletedAt(ticket.deletedAt) }}
                  </TableCell>
                  <TableCell class="px-5 py-4 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      :disabled="isRestoringTicket"
                      @click="handleRestore(ticket)"
                    >
                      <LoaderCircle
                        v-if="isRestoringTicket"
                        class="animate-spin"
                        aria-hidden="true"
                      />
                      <RotateCcw v-else aria-hidden="true" />
                      {{ isRestoringTicket ? 'Restoring…' : 'Restore' }}
                    </Button>
                  </TableCell>
                </TableRow>

                <TableRow v-if="deletedTickets.length === 0" class="border-0 bg-white">
                  <TableCell colspan="6" class="rounded-xl py-12 text-center">
                    <div class="space-y-1">
                      <p class="font-medium text-slate-700">Trash is empty</p>
                      <p class="text-sm text-slate-500">Deleted tickets will appear here.</p>
                    </div>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          <div
            class="flex flex-col gap-4 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div
              class="flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:items-center sm:gap-5"
            >
              <p>
                Showing {{ displayedStart }}–{{ displayedEnd }} of {{ deletedTotalCount }} deleted
                tickets
              </p>

              <label class="flex items-center gap-2">
                <span>Per page</span>
                <NativeSelect
                  :model-value="String(deletedPageSize)"
                  class="w-20"
                  aria-label="Deleted tickets per page"
                  @change="handlePageSizeChange"
                >
                  <NativeSelectOption value="10">10</NativeSelectOption>
                  <NativeSelectOption value="20">20</NativeSelectOption>
                  <NativeSelectOption value="50">50</NativeSelectOption>
                </NativeSelect>
              </label>
            </div>

            <Pagination
              :page="deletedCurrentPage"
              :items-per-page="deletedPageSize"
              :total="deletedTotalCount"
              :sibling-count="1"
              show-edges
              aria-label="Trash pages"
              class="mx-0 w-auto justify-center sm:justify-end"
              @update:page="goToPage"
            >
              <PaginationContent v-slot="{ items }">
                <PaginationPrevious />
                <template v-for="(item, index) in items" :key="index">
                  <PaginationItem
                    v-if="item.type === 'page'"
                    :value="item.value"
                    :is-active="item.value === deletedCurrentPage"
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
        </template>
      </section>
    </div>
  </main>
</template>
