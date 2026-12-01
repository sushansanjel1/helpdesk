<script setup lang="ts">
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui'
import UIImagePreview from '@/components/lib/UIImagePreview.vue'
import UIImageUploader from '@/components/lib/UIImageUploader.vue'
import { MAX_COMMENT_IMAGE_ATTACHMENTS } from '@/constants/attachment'

const props = defineProps<{
  title: string
  maxFiles: number
  disabled: boolean
}>()

const open = defineModel<boolean>('open', { default: false })
const files = defineModel<File[]>('files', { default: () => [] })

const emit = defineEmits<{
  cancel: []
  confirm: []
}>()

const imageAccept = 'image/jpeg, image/png, image/webp, image/gif'
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ props.title }}</DialogTitle>
      </DialogHeader>

      <p v-if="props.maxFiles === 0" class="text-sm text-muted-foreground" role="status">
        This comment already has the maximum of {{ MAX_COMMENT_IMAGE_ATTACHMENTS }} images.
      </p>
      <template v-else>
        <UIImageUploader
          v-model="files"
          :accept="imageAccept"
          :max-size="5"
          :max-files="props.maxFiles"
          :disabled="props.disabled"
        />
        <UIImagePreview v-model="files" multiple :disabled="props.disabled" />
      </template>

      <div class="flex justify-end gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          :disabled="props.disabled"
          @click="emit('cancel')"
        >
          Cancel
        </Button>
        <Button type="button" size="sm" :disabled="props.disabled" @click="emit('confirm')">
          Done
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
