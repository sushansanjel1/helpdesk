<script setup lang="ts">
import { Bell } from 'lucide-vue-next'
import { useNotificationStore } from '@/stores/notifications'
import NotificationItem from './NotificationItem.vue'

const notificationStore = useNotificationStore()

const markAllAsRead = () => {
  notificationStore.markAllAsRead()
}
</script>

<template>
  <div
    class="w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
  >
    <!-- Header -->
    <div class="flex items-center justify-between border-b border-slate-100 px-4 py-3">
      <div>
        <h3 class="text-sm font-semibold text-slate-900">Notifications</h3>
        <p class="text-xs text-slate-500">
          {{ notificationStore.unreadCount }} unread notifications
        </p>
      </div>

      <button
        v-if="notificationStore.unreadCount > 0"
        type="button"
        class="text-xs font-medium text-blue-600 transition hover:text-blue-700"
        @click="markAllAsRead"
      >
        Mark all as read
      </button>
    </div>

    <!-- Notification list -->
    <div class="max-h-90 overflow-y-auto">
      <NotificationItem
        v-for="notification in notificationStore.notifications"
        :key="notification.id"
        :notification="notification"
        @mark-as-read="notificationStore.markAsRead"
      />

      <!-- Empty state -->
      <div v-if="notificationStore.notifications.length === 0" class="px-4 py-10 text-center">
        <Bell class="mx-auto mb-2 h-8 w-8 text-slate-300" />
        <p class="text-sm font-medium text-slate-700">You're all caught up!</p>
        <p class="mt-1 text-xs text-slate-500">No notifications to show.</p>
      </div>
    </div>
  </div>
</template>
