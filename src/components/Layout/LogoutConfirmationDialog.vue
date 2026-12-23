<script setup lang="ts">
import { useRouter } from 'vue-router'
import { supabase } from '@/lib/supabase'
import { toast } from 'vue-sonner'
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
import { ref } from 'vue'
import { LoaderCircle } from 'lucide-vue-next'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const router = useRouter()

const isLoggingOut = ref(false)

const handleLogout = async () => {
  if (isLoggingOut.value) return
  isLoggingOut.value = true

  try {
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) throw error

    emit('update:open', false)
    await router.push('/login')
  } catch (error) {
    console.error('Logout failed:', error)
    toast.error('Failed to log out. Please try again.')
  } finally {
    isLoggingOut.value = false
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
