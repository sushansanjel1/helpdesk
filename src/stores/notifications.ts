import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { MOCK_NOTIFICATIONS } from '@/constants/notifications'
import type { Notification } from '@/types/notifications'

export const useNotificationStore = defineStore('notifications', () => {
  // State
  const notifications = ref<Notification[]>([...MOCK_NOTIFICATIONS])
  const isLoading = ref(false)

  // Getters
  const unreadCount = computed(
    () => notifications.value.filter((notification) => !notification.isRead).length,
  )

  // Actions
  const markAsRead = (id: number) => {
    const notification = notifications.value.find((item) => item.id === id)

    if (notification) {
      notification.isRead = true
    }
  }

  const markAllAsRead = () => {
    notifications.value.forEach((notification) => {
      notification.isRead = true
    })
  }

  return {
    notifications,
    isLoading,
    unreadCount,
    markAsRead,
    markAllAsRead,
  }
})
