<script setup lang="ts">
import { RouterView } from 'vue-router'
import 'vue-sonner/style.css'
import { Toaster } from 'vue-sonner'
import { TooltipProvider } from '@/components/ui'
</script>

<template>
  <Toaster position="top-right" rich-colors />
  <TooltipProvider>
    <RouterView />
  </TooltipProvider>
</template>

<style scoped></style>
