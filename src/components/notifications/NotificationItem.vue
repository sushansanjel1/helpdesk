<script setup lang="ts">
import { computed } from 'vue'
import { Ticket, MessageCircle, RefreshCw, UserCheck, Bell } from 'lucide-vue-next'
import type { Notification } from '@/types/notifications'

const props = defineProps<{
  notification: Notification
}>()

const emit = defineEmits<{
  markAsRead: [id: number]
}>()

const notificationIcon = computed(() => {
  switch (props.notification.type) {
    case 'assigned':
      return Ticket
    case 'comment':
      return MessageCircle
    case 'status':
      return RefreshCw
    case 'reassigned':
      return UserCheck
    default:
      return Bell
  }
})

const iconClasses = computed(() => {
  switch (props.notification.type) {
    case 'assigned':
      return 'bg-blue-100 text-blue-600'
    case 'comment':
      return 'bg-emerald-100 text-emerald-600'
    case 'status':
      return 'bg-amber-100 text-amber-600'
    case 'reassigned':
      return 'bg-purple-100 text-purple-600'
    default:
      return 'bg-slate-100 text-slate-600'
  }
})
</script>

<template>
  <div
    class="flex gap-3 border-b border-slate-100 px-4 py-3 transition hover:bg-slate-50"
    :class="!notification.isRead ? 'bg-blue-50/40' : ''"
  >
    <!-- Notification icon -->
    <div
      class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
      :class="iconClasses"
    >
      <component :is="notificationIcon" :size="17" />
    </div>

    <!-- Notification content -->
    <div class="min-w-0 flex-1">
      <div class="flex items-start justify-between gap-2">
        <p class="text-sm font-medium text-slate-900">
          {{ notification.title }}
        </p>

        <span
          v-if="!notification.isRead"
          class="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600"
        />
      </div>

      <p class="mt-0.5 text-xs leading-relaxed text-slate-600">
        {{ notification.message }}
      </p>

      <div class="mt-2 flex items-center justify-between">
        <span class="text-[11px] text-slate-400">
          {{ notification.ticketId }} · {{ notification.createdAt }}
        </span>

        <button
          v-if="!notification.isRead"
          type="button"
          class="text-[11px] font-medium text-blue-600 hover:text-blue-700"
          @click="emit('markAsRead', notification.id)"
        >
          Mark read
        </button>
      </div>
    </div>
  </div>
</template>
