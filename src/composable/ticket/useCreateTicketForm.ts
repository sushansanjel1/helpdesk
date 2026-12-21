//Handles the ticket creation form: validation, form state, sumission, and reset.

import { ref, computed } from 'vue'
import { useVuelidate } from '@vuelidate/core'
import { required, helpers } from '@vuelidate/validators'
import type { CreateTicketInput, Ticket } from '@/types/ticket'
import {
  MAX_TICKET_DESCRIPTION_LENGTH,
  MAX_TICKET_SUBJECT_LENGTH,
  MIN_TICKET_DESCRIPTION_LENGTH,
  MIN_TICKET_SUBJECT_LENGTH,
} from '@/constants/ticket'
import { getPlainText, hasMeaningfulText } from '@/utils/textChecker'
import { toast } from 'vue-sonner'

export function useCreateTicket(
  saveTicket: (ticket: CreateTicketInput, images: File[]) => Promise<Ticket | null>,
) {
  // Form state

  // const ticket = {
  //   subject: ref(''),
  //   description: ref(''),
  //   category: ref(''),
  //   priority: ref(''),
  //   type: ref(''),
  // }
  const subject = ref('')
  const description = ref('')
  const category = ref('')
  const priority = ref('')
  const type = ref('')

  // Loading state
  const isSaving = ref(false)

  // Validation rules
  const rules = computed(() => ({
    subject: {
      required: helpers.withMessage(
        'Please enter a subject.',
        (value: string) => value.trim().length > 0,
      ),
      minLength: helpers.withMessage(
        `Subject must be at least ${MIN_TICKET_SUBJECT_LENGTH} characters`,
        (value: string) => value.trim().length >= MIN_TICKET_SUBJECT_LENGTH,
      ),
      maxLength: helpers.withMessage(
        `Subject cannot exceed ${MAX_TICKET_SUBJECT_LENGTH} characters.`,
        (value: string) => value.length <= MAX_TICKET_SUBJECT_LENGTH,
      ),
    },
    description: {
      required: helpers.withMessage('Please enter a description.', (value: string) =>
        hasMeaningfulText(value),
      ),
      minLength: helpers.withMessage(
        `Description must contain at least ${MIN_TICKET_DESCRIPTION_LENGTH} characters.`,
        (value: string) => getPlainText(value).trim().length >= MIN_TICKET_DESCRIPTION_LENGTH,
      ),
      maxLength: helpers.withMessage(
        `Description cannot exceed ${MAX_TICKET_DESCRIPTION_LENGTH} characters.`,
        (value: string) => getPlainText(value).length <= MAX_TICKET_DESCRIPTION_LENGTH,
      ),
    },
    category: {
      required: helpers.withMessage('Please select a category.', required),
    },
    priority: {
      required: helpers.withMessage('Please select a priority', required),
    },
    type: {
      required: helpers.withMessage('Please select a type', required),
    },
  }))

  // Vuelidate instance
  const v$ = useVuelidate(rules, {
    subject,
    description,
    category,
    priority,
    type,
  })

  // Reset form values and validation
  function resetForm() {
    subject.value = ''
    description.value = ''
    category.value = ''
    priority.value = ''
    type.value = ''

    v$.value.$reset()
  }

  // Reset validation state only
  function resetValidation() {
    v$.value.$reset()
  }

  // Submit ticket
  async function createTicket(images: File[] = []): Promise<boolean> {
    if (isSaving.value) return false

    const isValid = await v$.value.$validate()
    if (!isValid) return false

    isSaving.value = true

    try {
      const newTicket: CreateTicketInput = {
        subject: subject.value.trim(),
        description: description.value.trim(),
        category: category.value,
        priority: priority.value,
        type: type.value,
      }

      const savedTicket = await saveTicket(newTicket, images)

      if (!savedTicket) return false

      resetForm()

      return true
    } catch {
      toast.error('Failed to create ticket.')
      return false
    } finally {
      isSaving.value = false
    }
  }

  return {
    subject,
    description,
    category,
    priority,
    type,
    isSaving,
    v$,
    createTicket,
    resetForm,
    resetValidation,
  }
}
