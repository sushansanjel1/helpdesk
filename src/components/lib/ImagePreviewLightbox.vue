<script setup lang="ts">
import { X } from 'lucide-vue-next'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui'

const props = defineProps<{
  open: boolean
  src: string
  alt: string
}>()

const emit = defineEmits<{
  close: []
}>()

function handleOpenChange(isOpen: boolean) {
  if (!isOpen) emit('close')
}
</script>

<template>
  <Dialog :open="props.open" @update:open="handleOpenChange">
    <DialogContent
      :show-close-button="false"
      class="flex max-h-[90vh] w-fit max-w-[90vw] items-center justify-center border-0 bg-transparent p-0 shadow-none"
    >
      <DialogTitle class="sr-only">Image preview: {{ props.alt }}</DialogTitle>

      <div class="relative flex max-h-[90vh] max-w-[90vw] items-center justify-center">
        <button
          type="button"
          aria-label="Close image preview"
          class="absolute right-2 top-2 z-10 rounded-full bg-black/70 p-2 text-white transition hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          @click="emit('close')"
        >
          <X class="size-5" aria-hidden="true" />
        </button>

        <img
          :src="props.src"
          :alt="props.alt"
          class="block max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl"
        />
      </div>
    </DialogContent>
  </Dialog>
</template>
