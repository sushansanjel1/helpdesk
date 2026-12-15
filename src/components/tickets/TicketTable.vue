<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Ticket } from '@/types/ticket'
import { RouterLink } from 'vue-router'
import {
  Badge,
  Button,
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Checkbox } from '@/components/ui/checkbox'
import RelativeTime from '@/components/lib/RelativeTime.vue'
import { getPriorityStyles } from '@/utils/priorityStyles'
import { MoveUpRight, Trash2, FileDown } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    tickets: Ticket[]
    title?: string
    description?: string
    showViewAll?: boolean
    showBulkActions?: boolean
    isDeletingSelected?: boolean
    canDeleteTicket?: (ticket: Ticket) => boolean
    showExportButton?: boolean
    isExporting?: boolean
  }>(),
  {
    showBulkActions: false,
    isDeletingSelected: false,
    canDeleteTicket: () => true,
    showExportButton: false,
    isExporting: false,
  },
)

const emit = defineEmits<{
  (event: 'bulk-delete', ticketIds: number[]): void
  (event: 'export-all'): void
}>()

const selectedTicketIds = ref<number[]>([])
const isDeleteConfirmationOpen = ref(false)

const deletableTickets = computed(() =>
  props.showBulkActions ? props.tickets.filter(props.canDeleteTicket) : [],
)

const selectedDeletableTicketIds = computed(() => {
  const selectedIds = new Set(selectedTicketIds.value)
  return deletableTickets.value
    .filter((ticket) => selectedIds.has(ticket.id))
    .map((ticket) => ticket.id)
})

const areAllDeletableTicketsSelected = computed(
  () =>
    deletableTickets.value.length > 0 &&
    selectedDeletableTicketIds.value.length === deletableTickets.value.length,
)

const isSomeDeletableTicketSelected = computed(
  () => selectedDeletableTicketIds.value.length > 0 && !areAllDeletableTicketsSelected.value,
)

watch(
  () => deletableTickets.value.map((ticket) => ticket.id),
  (ticketIds) => {
    selectedTicketIds.value = selectedTicketIds.value.filter((id) => ticketIds.includes(id))
  },
)

watch(
  () => props.showBulkActions,
  (isEnabled) => {
    if (!isEnabled) selectedTicketIds.value = []
  },
)

const toggleTicketSelection = (ticketId: number, checked: boolean | 'indeterminate') => {
  selectedTicketIds.value =
    checked === true
      ? [...selectedTicketIds.value, ticketId]
      : selectedTicketIds.value.filter((id) => id !== ticketId)
}

const toggleSelectAll = (checked: boolean | 'indeterminate') => {
  selectedTicketIds.value =
    checked === true ? deletableTickets.value.map((ticket) => ticket.id) : []
}

const confirmBulkDelete = () => {
  const ticketIds = [...selectedDeletableTicketIds.value]
  isDeleteConfirmationOpen.value = false
  emit('bulk-delete', ticketIds)
}

function getStatusVariant(status: Ticket['status']) {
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
</script>

<template>
  <section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
    <!-- Table heading -->
    <div
      class="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div class="space-y-1">
        <h2 class="text-lg font-semibold tracking-tight text-slate-900">
          {{ title || 'Tickets' }}
        </h2>

        <p class="text-sm text-slate-500">
          {{ description || 'Keep track of support requests.' }}
        </p>
      </div>

      <div class="flex items-center gap-3">
        <Button
          v-if="showExportButton"
          type="button"
          variant="outline"
          :disabled="isExporting"
          @click="emit('export-all')"
        >
          <FileDown class="mr-2 h-4 w-4" aria-hidden />
          <span>{{ isExporting ? 'Exporting...' : 'Export All' }}</span>
        </Button>

        <Button
          v-if="showBulkActions"
          type="button"
          variant="destructive"
          :disabled="
            selectedDeletableTicketIds.length === 0 ||
            areAllDeletableTicketsSelected ||
            isDeletingSelected
          "
          class="disabled:pointer-events-auto disabled:cursor-not-allowed"
          @click="isDeleteConfirmationOpen = true"
        >
          <Trash2 class="h-4 w-4" aria-hidden="true" />

          <span v-if="selectedDeletableTicketIds.length">
            ({{ selectedDeletableTicketIds.length }})
          </span>
        </Button>

        <RouterLink
          v-if="showViewAll"
          to="/tickets"
          class="inline-flex w-fit items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
        >
          View all tickets
        </RouterLink>
      </div>
    </div>

    <!-- Table background -->
    <div class="overflow-x-auto bg-slate-100/80 p-3 sm:p-4">
      <Table class="min-w-162.5 border-separate border-spacing-y-2">
        <!-- Table header -->
        <TableHeader>
          <TableRow class="border-0 hover:bg-transparent">
            <TableHead
              v-if="showBulkActions"
              class="w-12 rounded-l-lg bg-slate-100 px-3 py-4 text-center"
            >
              <Checkbox
                aria-label="Select all tickets on this page that you can delete"
                :model-value="
                  areAllDeletableTicketsSelected
                    ? true
                    : isSomeDeletableTicketSelected
                      ? 'indeterminate'
                      : false
                "
                :disabled="deletableTickets.length === 0 || isDeletingSelected"
                @update:model-value="toggleSelectAll"
              />
            </TableHead>

            <TableHead
              :class="[
                'w-24 bg-slate-100 px-5 py-4 text-xs font-medium uppercase tracking-wide text-slate-600',
                { 'rounded-l-lg': !showBulkActions },
              ]"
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
              Assignee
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
              Last updated
            </TableHead>

            <TableHead class="w-12 rounded-r-lg bg-slate-100 px-2 py-4" />
          </TableRow>
        </TableHeader>

        <!-- Table body -->
        <TableBody>
          <TableRow
            v-for="ticket in tickets"
            :key="ticket.id"
            class="border-0 bg-white transition-colors hover:bg-slate-50"
          >
            <TableCell
              v-if="showBulkActions"
              class="rounded-l-xl px-3 py-4 text-center"
              @click.stop
            >
              <Checkbox
                :aria-label="`Select ticket #${ticket.id}`"
                :model-value="selectedTicketIds.includes(ticket.id)"
                :disabled="!canDeleteTicket(ticket) || isDeletingSelected"
                @update:model-value="toggleTicketSelection(ticket.id, $event)"
              />
            </TableCell>

            <TableCell
              :class="[
                'px-5 py-4 font-medium tabular-nums text-slate-500',
                { 'rounded-l-xl': !showBulkActions },
              ]"
            >
              #{{ ticket.id }}
            </TableCell>
            <TableCell class="px-5 py-4 font-medium tabular-nums text-slate-500">
              {{ ticket.subject }}
            </TableCell>

            <TableCell class="max-w-45 truncate px-5 py-4 text-slate-600">
              {{ ticket.assignee ?? 'Unassigned' }}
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

            <TableCell class="px-5 py-4 text-xs text-slate-500">
              <RelativeTime v-if="ticket.updatedAt" :timestamp="ticket.updatedAt" />
              <span v-else>—</span>
            </TableCell>

            <TableCell class="px-5 py-4 rounded-r-xl">
              <Tooltip>
                <TooltipTrigger as-child>
                  <button
                    type="button"
                    aria-label="View ticket details"
                    class="inline-flex h-8 w-8 items-center justify-center text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                    @click="
                      $router.push({
                        name: 'ticket-details',
                        params: { publicId: ticket.publicId },
                      })
                    "
                  >
                    <MoveUpRight class="h-4 w-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent class="px-3 py-2 text-center text-sm">
                  View ticket details
                </TooltipContent>
              </Tooltip>
            </TableCell>
          </TableRow>

          <!-- Empty state -->
          <TableRow v-if="tickets.length === 0" class="border-0 bg-white">
            <TableCell :colspan="showBulkActions ? 8 : 7" class="rounded-xl py-12 text-center">
              <div class="space-y-1">
                <p class="font-medium text-slate-700">No tickets found</p>
                <p class="text-sm text-slate-500">Tickets will appear here when available.</p>
              </div>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <!-- Table footer -->
    <div class="border-t border-slate-100 px-6 py-3">
      <p class="text-xs text-slate-500">
        {{ tickets.length }}
        {{ tickets.length === 1 ? 'ticket' : 'tickets' }} displayed
      </p>
    </div>

    <AlertDialog v-model:open="isDeleteConfirmationOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Move selected tickets to Trash?</AlertDialogTitle>
          <AlertDialogDescription>
            {{ selectedDeletableTicketIds.length }}
            {{ selectedDeletableTicketIds.length === 1 ? 'ticket will' : 'tickets will' }} be moved
            to Trash and can be restored by a manager.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel :disabled="isDeletingSelected">Cancel</AlertDialogCancel>
          <AlertDialogAction :disabled="isDeletingSelected" @click="confirmBulkDelete">
            Move to Trash
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </section>
</template>
