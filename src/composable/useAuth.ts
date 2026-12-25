import { ref } from 'vue'
import { authService } from '@/services/authService'
import { toast } from 'vue-sonner'
import { getErrorMessage } from '@/utils/errorMessage'

export function useLogin() {
  const isLoading = ref(false)
  const errorMessage = ref('')

  const login = async (email: string, password: string) => {
    if (isLoading.value) return false

    errorMessage.value = ''
    isLoading.value = true

    try {
      await authService.signIn(email, password)
      return true
    } catch (error) {
      errorMessage.value = getErrorMessage(error)
      return false
    } finally {
      isLoading.value = false
    }
  }
  return {
    isLoading,
    errorMessage,
    login,
  }
}

export function useLogout() {
  const isLoggingOut = ref(false)

  const logout = async () => {
    if (isLoggingOut.value) return false

    isLoggingOut.value = true

    try {
      await authService.signOut()
      return true
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      isLoggingOut.value = false
    }
  }

  return {
    isLoggingOut,
    logout,
  }
}
