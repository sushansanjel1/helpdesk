<script setup lang="ts">
import type { Ticket } from '@/types/ticket'
import { RouterLink } from 'vue-router'
import {
  Badge,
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
import RelativeTime from '@/components/lib/RelativeTime.vue'
import { getPriorityStyles } from '@/utils/priorityStyles'
import { MoveUpRight } from 'lucide-vue-next'

// Props received from the parent component
defineProps<{
  tickets: Ticket[]
  title?: string
  description?: string
  showViewAll?: boolean
}>()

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

      <RouterLink
        v-if="showViewAll"
        to="/tickets"
        class="inline-flex w-fit items-center justify-center rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
      >
        View all tickets
      </RouterLink>
    </div>

    <!-- Table background -->
    <div class="overflow-x-auto bg-slate-100/80 p-3 sm:p-4">
      <Table class="min-w-162.5 border-separate border-spacing-y-2">
        <!-- Table header -->
        <TableHeader>
          <TableRow class="border-0 hover:bg-transparent">
            <TableHead
              class="w-24 rounded-l-lg bg-slate-100 px-5 py-4 text-xs font-medium uppercase tracking-wide text-slate-600"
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
              class="rounded-r-lg bg-slate-100 px-5 py-4 text-xs font-medium uppercase tracking-wide text-slate-600"
            >
              Last updated
            </TableHead>
          </TableRow>
        </TableHeader>

        <!-- Table body -->
        <TableBody>
          <TableRow
            v-for="ticket in tickets"
            :key="ticket.id"
            class="cursor-pointer border-0 bg-white transition-colors hover:bg-slate-50"
          >
            <TableCell class="rounded-l-xl px-5 py-4 font-medium tabular-nums text-slate-500">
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

            <TableCell class="rounded-r-xl px-5 py-4 text-xs text-slate-500">
              <RelativeTime v-if="ticket.updatedAt" :timestamp="ticket.updatedAt" />
              <span v-else>—</span>
            </TableCell>

            <TableCell class="px-5 py-4">
              <Tooltip>
                <TooltipTrigger as-child>
                  <button
                    type="button"
                    aria-label="View ticket details"
                    class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
                    @click="$router.push({ name: 'ticket-details', params: { id: ticket.id } })"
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
            <TableCell colspan="6" class="rounded-xl py-12 text-center">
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
  </section>
</template>
