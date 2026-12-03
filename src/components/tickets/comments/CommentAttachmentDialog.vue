<script setup lang="ts">
import ImageUploadDialog from '@/components/lib/ImageUploadDialog.vue'
import { MAX_COMMENT_IMAGE_ATTACHMENTS } from '@/constants/attachment'

const props = defineProps<{
  title: string
  maxFiles: number
  disabled: boolean
  existingImageUrls: Array<string | null>
}>()

const open = defineModel<boolean>('open', { default: false })
const files = defineModel<File[]>('files', { default: () => [] })

const emit = defineEmits<{
  cancel: []
  confirm: []
}>()
</script>

<template>
  <ImageUploadDialog
    v-model:open="open"
    v-model:files="files"
    :title="props.title"
    accept="image/jpeg, image/png, image/webp, image/gif"
    :max-size="5"
    :max-files="props.maxFiles"
    :existing-image-urls="props.existingImageUrls"
    :disabled="props.disabled"
    confirm-label="Done"
    :empty-message="`This comment already has the maximum of ${MAX_COMMENT_IMAGE_ATTACHMENTS} images.`"
    @cancel="emit('cancel')"
    @confirm="emit('confirm')"
  />
</template>
