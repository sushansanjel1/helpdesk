<script setup lang="ts">
import { LoaderCircle } from 'lucide-vue-next'
import { Button } from '@/components/ui'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

const props = defineProps<{
  fileName: string | null
  contextDescription: string
  isDeleting: boolean
}>()

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{
  confirm: []
  dismiss: []
}>()

const updateOpen = (nextOpen: boolean) => {
  if (!nextOpen && props.isDeleting) return

  open.value = nextOpen
  if (!nextOpen) emit('dismiss')
}
</script>

<template>
  <AlertDialog :open="open" @update:open="updateOpen">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Remove image?</AlertDialogTitle>
        <AlertDialogDescription>
          <template v-if="props.fileName">
            {{ props.fileName }} will be permanently removed from {{ props.contextDescription }}.
            This action cannot be undone.
          </template>
        </AlertDialogDescription>
      </AlertDialogHeader>

      <AlertDialogFooter>
        <AlertDialogCancel :disabled="props.isDeleting">Cancel</AlertDialogCancel>
        <Button
          type="button"
          variant="destructive"
          :disabled="props.isDeleting || !props.fileName"
          @click="emit('confirm')"
        >
          <LoaderCircle v-if="props.isDeleting" class="animate-spin" aria-hidden="true" />
          {{ props.isDeleting ? 'Removing...' : 'Remove image' }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
