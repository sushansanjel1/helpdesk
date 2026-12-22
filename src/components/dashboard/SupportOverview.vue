<script setup lang="ts">
import { computed } from 'vue'
import type { Ticket } from '@/types/ticket.ts'
import StatCard from './StatCard.vue'

const props = defineProps<{
  tickets: Ticket[]
}>()

const openTicketsValue = computed(
  () => props.tickets.filter((ticket) => ticket.status === 'open').length,
)

const inProgressTicketsValue = computed(
  () => props.tickets.filter((ticket) => ticket.status === 'in-progress').length,
)

const resolvedTicketsValue = computed(
  () => props.tickets.filter((ticket) => ticket.status === 'resolved').length,
)

const closedTicketsValue = computed(
  () => props.tickets.filter((ticket) => ticket.status === 'closed').length,
)
</script>

<template>
  <section class="space-y-6">
    <!-- Statistics cards -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard process="Open" :value="openTicketsValue" />
      <StatCard process="InProgress" :value="inProgressTicketsValue" />
      <StatCard process="Resolved" :value="resolvedTicketsValue" />
      <StatCard process="ClosedTickets" :value="closedTicketsValue" />
    </div>
  </section>
</template>
