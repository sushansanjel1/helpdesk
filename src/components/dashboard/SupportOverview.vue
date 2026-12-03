<script setup lang="ts">
import StatCard from './StatCard.vue'
import { computed, onMounted } from 'vue'
import { useTickets } from '@/composable/ticket/useTickets.ts'

const { tickets, fetchTickets } = useTickets()

const assignedTicketsValue = computed(
  () => tickets.value.filter((ticket) => ticket.assignee !== null).length,
)

const inProgressTicketsValue = computed(
  () => tickets.value.filter((ticket) => ticket.status === 'in-progress').length,
)
const urgentTicketsValue = computed(
  () => tickets.value.filter((ticket) => ticket.priority.toLowerCase() === 'urgent').length,
)
const resolvedTicketsValue = computed(
  () => tickets.value.filter((ticket) => ticket.status === 'resolved').length,
)

onMounted(() => {
  fetchTickets()
})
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
