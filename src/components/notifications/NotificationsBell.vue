<script setup lang="ts">
import { Bell } from 'lucide-vue-next'
import { useNotificationStore } from '@/stores/notifications'

import NotificationDropdown from './NotificationDropdown.vue'

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

const notificationStore = useNotificationStore()
</script>

<template>
  <Popover>
    <PopoverTrigger as-child>
      <button
        type="button"
        aria-label="Notifications"
        class="relative flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
      >
        <Bell class="h-5 w-5" aria-hidden="true" />

        <!-- Unread notification count -->
        <span
          v-if="notificationStore.unreadCount > 0"
          class="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-semibold leading-none text-white"
        >
          {{ notificationStore.unreadCount > 99 ? '99+' : notificationStore.unreadCount }}
        </span>
      </button>
    </PopoverTrigger>

    <PopoverContent
      align="end"
      :side-offset="8"
      class="w-auto border-0 bg-transparent p-0 shadow-none"
    >
      <NotificationDropdown />
    </PopoverContent>
  </Popover>
</template>
