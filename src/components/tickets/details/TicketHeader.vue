<script setup lang="ts">
import { ref, watch, nextTick, onBeforeUnmount } from 'vue'
import type { Ticket } from '@/types/ticket'
import { Button } from '@/components/ui'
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

watch(
  () => props.ticket.subject,
  (newSubject) => {
    editedSubject.value = newSubject
    isEditing.value = false
  },
)

const startEditing = async () => {
  editedSubject.value = props.ticket.subject
  areActionsVisible.value = true
  isEditing.value = true

  await nextTick()
  subjectInput.value?.focus()
  subjectInput.value?.select()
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
  if (props.isSaving) return

  const subject = editedSubject.value.trim()

  if (subject.length < 5) return

  if (subject === props.ticket.subject) {
    isEditing.value = false
    return
  }

  emit('save', subject)
}
</script>

<template>
  <section class="space-y-3">
    <p class="font-semibold text-foreground">Subject:</p>
    <div ref="subjectSection" class="min-h-20">
      <Transition name="subject-mode" mode="out-in">
        <!-- Inline editable subject -->
        <div v-if="isEditing" key="editing" class="space-y-2">
          <input
            ref="subjectInput"
            v-model="editedSubject"
            maxlength="150"
            class="w-full rounded-md border border-input bg-background px-3 py-2 text-xl leading-6 font-semibold tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            placeholder="Enter ticket subject"
            @focus="areActionsVisible = true"
            @pointerdown="areActionsVisible = true"
            @keydown.enter.prevent="saveSubject"
            @keydown.esc="cancelEditing"
          />

          <Transition name="subject-actions">
            <div v-if="areActionsVisible" class="flex items-center justify-end gap-2">
              <Button
                size="icon"
                class="h-8 w-8"
                title="Save subject"
                :disabled="props.isSaving || editedSubject.trim().length < 5"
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
          class="min-h-20 cursor-text -mx-2 rounded-md border border-transparent px-2 py-1 text-xl leading-6 font-semibold tracking-tight text-foreground transition-colors hover:border-border hover:bg-muted/40"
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
