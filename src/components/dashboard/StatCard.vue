<script setup lang="ts">
const props = defineProps<{
  process: 'Open' | 'InProgress' | 'Resolved' | 'ClosedTickets'
  value: number
}>()

const statConfig = {
  Open: {
    label: 'Open',
    symbol: 'O',
    iconClass: 'bg-blue-50 text-blue-600',
    barClass: 'w-1/3 bg-blue-500',
  },
  InProgress: {
    label: 'In Progress',
    symbol: 'P',
    iconClass: 'bg-amber-50 text-amber-600',
    barClass: 'w-1/2 bg-amber-500',
  },
  Resolved: {
    label: 'Resolved',
    symbol: 'R',
    iconClass: 'bg-emerald-50 text-emerald-600',
    barClass: 'w-4/5 bg-emerald-500',
  },
  ClosedTickets: {
    label: 'Closed Tickets',
    symbol: '✓',
    iconClass: 'bg-slate-100 text-slate-600',
    barClass: 'w-full bg-slate-500',
  },
}

const config = statConfig[props.process]
</script>

<template>
  <div
    class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md"
  >
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="text-sm font-medium text-slate-500">
          {{ config.label }}
        </p>

        <p class="mt-3 text-3xl font-bold tracking-tight text-slate-900">
          {{ props.value }}
        </p>
      </div>

      <div
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
        :class="config.iconClass"
      >
        <span class="text-lg font-semibold">
          {{ config.symbol }}
        </span>
      </div>
    </div>

    <div class="mt-4 h-1 w-full overflow-hidden rounded-full bg-slate-100">
      <div class="h-full rounded-full" :class="config.barClass" />
    </div>
  </div>
</template>
