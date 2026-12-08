<script setup lang="ts">
import { computed } from 'vue'
import type { Ticket } from '@/types/ticket.ts'
import StatCard from './StatCard.vue'

const props = defineProps<{
  tickets: Ticket[]
}>()

const assignedTicketsValue = computed(
  () => props.tickets.filter((ticket) => ticket.assignee !== null).length,
)

const inProgressTicketsValue = computed(
  () => props.tickets.filter((ticket) => ticket.status === 'in-progress').length,
)
const urgentTicketsValue = computed(
  () => props.tickets.filter((ticket) => ticket.priority.toLowerCase() === 'urgent').length,
)
const resolvedTicketsValue = computed(
  () => props.tickets.filter((ticket) => ticket.status === 'resolved').length,
)
</script>

<template>
  <section class="space-y-6">
    <!-- Statistics cards -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard process="Assigned" :value="assignedTicketsValue" />
      <StatCard process="InProgress" :value="inProgressTicketsValue" />
      <StatCard process="Urgent" :value="urgentTicketsValue" />
      <StatCard process="Resolved" :value="resolvedTicketsValue" />
    </div>
  </section>
</template>
