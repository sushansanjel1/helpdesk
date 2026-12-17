<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppNavigation from '@/components/Layout/AppNavigation.vue'
import NotificationsBell from '@/components/notifications/NotificationsBell.vue'
import { useAuthStore } from '@/stores/auth'
import { onMounted, onUnmounted, ref } from 'vue'

const authStore = useAuthStore()

const isSidebarCollapsed = ref(false)

const toggleSidebar = () => {
  isSidebarCollapsed.value = !isSidebarCollapsed.value
}

const handleViewportChange = () => {
  const isDesktop = window.matchMedia('(min-width: 1024px)').matches

  if (!isDesktop) {
    isSidebarCollapsed.value = false
  }
}

onMounted(() => {
  window.addEventListener('resize', handleViewportChange)
  handleViewportChange()
})

onUnmounted(() => {
  window.removeEventListener('resize', handleViewportChange)
})
</script>

<template>
  <div class="min-h-screen bg-white">
    <AppNavigation :is-collapsed="isSidebarCollapsed" @toggle-sidebar="toggleSidebar" />

    <div
      :class="isSidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'"
      class="sticky top-16 z-20 bg-white transition-[margin] duration-300 ease-in-out lg:top-0"
    >
      <div v-if="authStore.isLoading" class="px-4 py-2 sm:px-6 lg:px-8">
        <div class="mx-auto max-w-7xl">Loading user profile...</div>
      </div>

      <div v-else-if="authStore.profile" class="px-4 py-2 sm:px-6 lg:px-8">
        <div class="mx-auto flex max-w-7xl items-center justify-between text-sm text-slate-600">
          <div>
            Welcome, {{ authStore.profile.fullName || 'User' }}!
            <span class="ml-2 capitalize"> ({{ authStore.profile.role }}) </span>
          </div>

          <NotificationsBell />
        </div>
      </div>

      <div
        v-else-if="authStore.errorMessage"
        class="px-4 py-2 text-sm text-red-600 sm:px-6 lg:px-8"
      >
        <div class="mx-auto max-w-7xl">{{ authStore.errorMessage }}</div>
      </div>
    </div>

    <main
      :class="isSidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'"
      class="min-w-0 flex-1 transition-[margin] duration-300 ease-in-out"
    >
      <RouterView />
    </main>
  </div>
</template>
