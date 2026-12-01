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
import type { TicketComment } from '@/types/comment'

const props = defineProps<{
  comment: TicketComment | null
  deletingCommentId: string | null
}>()

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{
  confirm: []
  dismiss: []
}>()

const updateOpen = (nextOpen: boolean) => {
  open.value = nextOpen
  if (!nextOpen && props.deletingCommentId === null) emit('dismiss')
}
</script>

<template>
  <AlertDialog :open="open" @update:open="updateOpen">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Delete comment?</AlertDialogTitle>
        <AlertDialogDescription>
          This action cannot be undone. Deleting a parent comment also deletes its replies.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <AlertDialogFooter>
        <AlertDialogCancel :disabled="props.deletingCommentId !== null">Cancel</AlertDialogCancel>
        <Button
          type="button"
          variant="destructive"
          :disabled="props.deletingCommentId !== null || !props.comment"
          @click="emit('confirm')"
        >
          <LoaderCircle
            v-if="props.deletingCommentId === props.comment?.id"
            class="animate-spin"
            aria-hidden="true"
          />
          {{ props.deletingCommentId === props.comment?.id ? 'Deleting...' : 'Delete' }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
