<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { useVuelidate } from '@vuelidate/core'
import { required, minLength, maxLength, helpers } from '@vuelidate/validators'
import type { UserProfile } from '@/types/auth'
import { Button } from '../ui'
import { Save } from 'lucide-vue-next'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog'

const props = defineProps<{
  profile: UserProfile | null
  isSaving: boolean
}>()

const emit = defineEmits<{
  (event: 'save', data: { fullName: string }): void
}>()

const fullName = ref(props.profile?.fullName ?? '')
const showSaveConfirmation = ref(false)

const rules = computed(() => ({
  fullName: {
    required: helpers.withMessage('Full name is required.', required),
    minLength: helpers.withMessage('Full name must be at least 2 characters.', minLength(2)),
    maxlength: helpers.withMessage('Full name cannot exceed 50 characters.', maxLength(50)),
  },
}))

const v$ = useVuelidate(rules, {
  fullName,
})

watch(
  () => props.profile?.fullName,
  (profileFullName) => {
    fullName.value = profileFullName ?? ''
  },
  { immediate: true },
)

const handleSave = async () => {
  const isValid = await v$.value.$validate()

  if (!isValid) return

  showSaveConfirmation.value = true
}

const confirmSave = () => {
  showSaveConfirmation.value = false

  emit('save', {
    fullName: fullName.value.trim(),
  })
}
</script>

<template>
  <div class="rounded-xl border border-slate-200 bg-white p-6">
    <h3 class="mb-5 text-base font-semibold text-slate-900">Personal Information</h3>

    <form class="space-y-6" @submit.prevent="handleSave">
      <div class="grid gap-6 sm:grid-cols-2">
        <div>
          <label for="fullName" class="text-sm text-slate-500">Full Name</label>
          <input
            id="fullName"
            v-model="fullName"
            type="text"
            maxlength="50"
            placeholder="Enter your full name"
            :class="[
              'mt-1 w-full rounded-md border px-3 py-2 text-sm font-medium text-slate-900 outline-none transition focus:ring-2',
              v$.fullName.$error
                ? 'border-red-500 focus:border-red-500 focus:ring-red-100'
                : 'border-slate-300 focus:border-blue-500 focus:ring-blue-100',
            ]"
            @blur="v$.fullName.$touch()"
          />
          <p v-if="v$.fullName.$error" class="mt-1 text-xs text-red-500">
            {{ v$.fullName.$errors[0]?.$message }}
          </p>
        </div>

        <div>
          <p class="text-sm text-slate-500">Email Address</p>
          <p class="mt-1 font-medium text-slate-900">
            {{ profile?.email || 'Not available' }}
          </p>
        </div>

        <div>
          <p class="text-sm text-slate-500">Account Role</p>
          <p class="mt-1 font-medium capitalize text-slate-900">
            {{ profile?.role || 'Not available' }}
          </p>
        </div>
      </div>

      <div class="flex justify-end">
        <Button type="submit" :disabled="isSaving">
          <Save :size="16" class="mr-2" />
          {{ isSaving ? 'Updating...' : 'Update Profile' }}
        </Button>
      </div>
    </form>

    <AlertDialog v-model:open="showSaveConfirmation">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Save Profile Changes?</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to save your updated profile information?
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel :disabled="isSaving"> Go Back </AlertDialogCancel>
          <AlertDialogAction :disabled="isSaving" @click="confirmSave">
            Confirm Changes
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
