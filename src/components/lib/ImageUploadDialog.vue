<script setup lang="ts">
import { computed } from 'vue'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui'
import UIImagePreview from '@/components/lib/UIImagePreview.vue'
import UIImageUploader from '@/components/lib/UIImageUploader.vue'
import { LoaderCircle } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    title: string
    description?: string
    accept?: string
    maxSize?: number
    maxFiles: number
    multiple?: boolean
    disabled?: boolean
    isProcessing?: boolean
    confirmLabel?: string
    processingLabel?: string
    emptyMessage?: string
  }>(),
  {
    accept: 'image/png, image/jpeg, image/webp, image/gif',
    maxSize: 5,
    multiple: true,
    disabled: false,
    isProcessing: false,
    confirmLabel: 'Add images',
    processingLabel: 'Uploading...',
  },
)

const open = defineModel<boolean>('open', { default: false })
const files = defineModel<File[]>('files', { default: () => [] })
const uploaderFiles = computed<File[] | File | null>({
  get: () => (props.multiple ? files.value : (files.value[0] ?? null)),
  set: (value) => {
    const selectedFiles = Array.isArray(value) ? value : value ? [value] : []
    files.value = props.multiple ? selectedFiles : selectedFiles.slice(0, 1)
  },
})

const emit = defineEmits<{
  cancel: []
  confirm: []
}>()

const updateOpen = (nextOpen: boolean) => {
  if (!nextOpen && props.isProcessing) return

  if (!nextOpen) emit('cancel')
  open.value = nextOpen
}

const confirmUpload = () => {
  if (
    props.disabled ||
    props.isProcessing ||
    files.value.length === 0
  ) {
    return
  }

  emit('confirm')
}
</script>

<template>
  <Dialog :open="open" @update:open="updateOpen">
    <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ props.title }}</DialogTitle>
        <DialogDescription v-if="props.description">
          {{ props.description }}
        </DialogDescription>
      </DialogHeader>

      <p v-if="props.maxFiles === 0" class="text-sm text-muted-foreground" role="status">
        {{ props.emptyMessage || 'No more images can be added.' }}
      </p>
      <template v-else>
        <UIImageUploader
          v-model="uploaderFiles"
          :accept="props.accept"
          :multiple="props.multiple"
          :max-size="props.maxSize"
          :max-files="props.maxFiles"
          :disabled="props.disabled || props.isProcessing"
        />
        <UIImagePreview
          v-model="uploaderFiles"
          :multiple="props.multiple"
          :disabled="props.disabled || props.isProcessing"
        />
      </template>

      <div class="flex justify-end gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          :disabled="props.isProcessing"
          @click="updateOpen(false)"
        >
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          :disabled="
            props.disabled ||
            props.isProcessing ||
            props.maxFiles === 0 ||
            files.length === 0
          "
          @click="confirmUpload"
        >
          <LoaderCircle v-if="props.isProcessing" class="animate-spin" aria-hidden="true" />
          {{ props.isProcessing ? props.processingLabel : props.confirmLabel }}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
