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
import type { Ticket } from '@/types/ticket'

const props = defineProps<{
  ticket: Ticket | null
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
        <AlertDialogTitle>Move ticket to Trash?</AlertDialogTitle>
        <AlertDialogDescription>
          <template v-if="props.ticket">
            Ticket #{{ props.ticket.id }} will be moved to Trash. It will not be permanently
            deleted and can be restored by a manager.
          </template>
          <template v-else>
            This ticket will be moved to Trash, not permanently deleted.
          </template>
        </AlertDialogDescription>
      </AlertDialogHeader>

      <AlertDialogFooter>
        <AlertDialogCancel :disabled="props.isDeleting">Cancel</AlertDialogCancel>
        <Button
          type="button"
          variant="destructive"
          :disabled="props.isDeleting || !props.ticket"
          @click="emit('confirm')"
        >
          <LoaderCircle v-if="props.isDeleting" class="animate-spin" aria-hidden="true" />
          {{ props.isDeleting ? 'Deleting...' : 'Delete' }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
