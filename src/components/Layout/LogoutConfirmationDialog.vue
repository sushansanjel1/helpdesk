<script setup lang="ts">
import { useRouter } from 'vue-router'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { LoaderCircle } from 'lucide-vue-next'
import { useLogout } from '@/composable/useAuth'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const router = useRouter()

const { isLoggingOut, logout } = useLogout()

const handleLogout = async () => {
  const success = await logout()

  if (success) {
    emit('update:open', false)
    await router.push('/login')
  }
}

const handleOpenChange = (open: boolean) => {
  if (isLoggingOut.value) return
  emit('update:open', open)
}
</script>

<template>
  <AlertDialog :open="props.open" @update:open="handleOpenChange">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Are you sure you want to log out?</AlertDialogTitle>

        <AlertDialogDescription>
          You will need to sign in again to access your HelpDesk workspace.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <AlertDialogFooter>
        <AlertDialogCancel as-child>
          <Button variant="outline" :disabled="isLoggingOut"> Cancel </Button>
        </AlertDialogCancel>

        <Button variant="destructive" :disabled="isLoggingOut" @click="handleLogout">
          <LoaderCircle v-if="isLoggingOut" class="mr-2 h-4 w-4 animate-spin" />
          {{ isLoggingOut ? 'Logging out...' : 'Log Out' }}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
