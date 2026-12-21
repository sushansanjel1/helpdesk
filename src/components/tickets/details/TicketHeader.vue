<script setup lang="ts">
import { ref, watch, onBeforeUnmount, computed } from 'vue'
import type { Ticket } from '@/types/ticket'
import { Button } from '@/components/ui'
import { MAX_TICKET_SUBJECT_LENGTH, MIN_TICKET_SUBJECT_LENGTH } from '@/constants/ticket'
import { Check, X } from 'lucide-vue-next'

const props = defineProps<{
  ticket: Ticket
  isSaving?: boolean
}>()

const emit = defineEmits<{
  save: [subject: string]
}>()

const isEditing = ref(false)
const areActionsVisible = ref(true)
const editedSubject = ref(props.ticket.subject)
const subjectInput = ref<HTMLInputElement | null>(null)
const subjectSection = ref<HTMLElement | null>(null)

const subjectValidationMessage = computed(() => {
  if (editedSubject.value.trim().length < MIN_TICKET_SUBJECT_LENGTH) {
    return `Subject must be at least ${MIN_TICKET_SUBJECT_LENGTH} characters`
  }
  if (editedSubject.value.length > MAX_TICKET_SUBJECT_LENGTH) {
    return `Subject cannot exceed ${MAX_TICKET_SUBJECT_LENGTH} characters.`
  }
  return null
})

watch(
  () => props.ticket.subject,
  (newSubject) => {
    editedSubject.value = newSubject
    isEditing.value = false
  },
)

const startEditing = () => {
  editedSubject.value = props.ticket.subject
  areActionsVisible.value = true
  isEditing.value = true
}

const focusSubjectInput = () => {
  subjectInput.value?.focus()
}

const hideActionsOnOutsideClick = (event: PointerEvent) => {
  if (event.target instanceof Node && !subjectSection.value?.contains(event.target)) {
    areActionsVisible.value = false
  }
}

watch(isEditing, (editing) => {
  if (editing) {
    document.addEventListener('pointerdown', hideActionsOnOutsideClick)
  } else {
    document.removeEventListener('pointerdown', hideActionsOnOutsideClick)
  }
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', hideActionsOnOutsideClick)
})

const cancelEditing = () => {
  editedSubject.value = props.ticket.subject
  isEditing.value = false
}

const saveSubject = () => {
  if (props.isSaving || subjectValidationMessage.value) return

  const subject = editedSubject.value.trim()

  if (subject === props.ticket.subject) {
    isEditing.value = false
    return
  }

  emit('save', subject)
}
</script>

<template>
  <section class="space-y-2">
    <p class="font-semibold text-foreground">Subject:</p>
    <div ref="subjectSection" class="relative">
      <Transition name="subject-mode" mode="out-in" @enter="focusSubjectInput">
        <!-- Inline editable subject -->
        <div v-if="isEditing" key="editing">
          <div class="relative">
            <input
              ref="subjectInput"
              v-model="editedSubject"
              :aria-invalid="Boolean(subjectValidationMessage)"
              class="w-full rounded-md border border-input bg-background px-3 py-2 pr-20 leading-6 font-semibold tracking-tight text-foreground outline-none placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Enter ticket subject"
              @focus="areActionsVisible = true"
              @pointerdown="areActionsVisible = true"
              @keydown.enter.prevent="saveSubject"
              @keydown.esc="cancelEditing"
            />
            <span
              class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground"
              :aria-label="`${editedSubject.length} of ${MAX_TICKET_SUBJECT_LENGTH} characters`"
              aria-live="polite"
            >
              {{ editedSubject.length }}/{{ MAX_TICKET_SUBJECT_LENGTH }}
            </span>
          </div>

          <p v-if="subjectValidationMessage" class="mt-1 text-xs text-destructive" role="alert">
            {{ subjectValidationMessage }}
          </p>

          <Transition name="subject-actions">
            <div
              v-if="areActionsVisible"
              class="absolute right-0 top-full z-10 mt-2 flex items-center gap-2"
            >
              <Button
                size="icon"
                class="h-8 w-8"
                title="Save subject"
                :disabled="props.isSaving || Boolean(subjectValidationMessage)"
                @click="saveSubject"
              >
                <Check v-if="!isSaving" />
                <span v-else>...</span>
              </Button>

              <Button
                size="icon"
                variant="outline"
                class="h-8 w-8"
                title="Cancel editing"
                :disabled="isSaving"
                @click="cancelEditing"
              >
                <X />
              </Button>
            </div>
          </Transition>
        </div>

        <p
          v-else
          key="display"
          class="-mx-2 flex min-h-11 cursor-text items-center rounded-md px-2 text-xl leading-6 font-semibold tracking-tight text-foreground transition-shadow hover:bg-gray-100"
          title="Click to edit subject"
          @click="startEditing"
        >
          {{ ticket.subject }}
        </p>
      </Transition>
    </div>
  </section>
</template>

<style scoped>
.subject-mode-enter-active,
.subject-mode-leave-active,
.subject-actions-enter-active,
.subject-actions-leave-active {
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}

.subject-mode-enter-from,
.subject-mode-leave-to,
.subject-actions-enter-from,
.subject-actions-leave-to {
  opacity: 0;
  transform: translateY(0.2rem);
}

@media (prefers-reduced-motion: reduce) {
  .subject-mode-enter-active,
  .subject-mode-leave-active,
  .subject-actions-enter-active,
  .subject-actions-leave-active {
    transition: none;
  }
}
</style>
