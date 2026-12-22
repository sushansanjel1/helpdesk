<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Button } from '@/components/ui'
import { MAX_TICKET_DESCRIPTION_LENGTH, MIN_TICKET_DESCRIPTION_LENGTH } from '@/constants/ticket'
import { useTicketDescriptionExpandable } from '@/composable/useTicketDescriptionExpandable'
import { sanitizeRichText } from '@/lib/utils'
import { getPlainText, hasMeaningfulText } from '@/utils/textChecker'
import TiptapRichTextEditor from '@/components/tickets/TiptapRichTextEditor.vue'

const props = defineProps<{
  description: string
  isSaving?: boolean
}>()

const emit = defineEmits<{
  save: [description: string]
}>()

const isEditing = ref(false)
const editedDescription = ref(props.description)
const safeDescription = computed(() => sanitizeRichText(props.description))
const {
  contentElement: descriptionContent,
  isExpanded: isDescriptionExpanded,
  hasOverflow: hasDescriptionOverflow,
} = useTicketDescriptionExpandable(safeDescription)

const descriptionValidationMessage = computed(() => {
  const plainText = getPlainText(sanitizeRichText(editedDescription.value))

  if (plainText.trim().length < MIN_TICKET_DESCRIPTION_LENGTH) {
    return `Description must contain at least ${MIN_TICKET_DESCRIPTION_LENGTH} characters.`
  }
  if (plainText.length > MAX_TICKET_DESCRIPTION_LENGTH) {
    return `Description cannot exceed ${MAX_TICKET_DESCRIPTION_LENGTH} characters.`
  }

  return null
})

//Keep the Local description synchronized with the ticket

watch(
  () => props.description,
  (newDescription) => {
    if (!isEditing.value) {
      editedDescription.value = newDescription
    }
  },
)

const startEditing = () => {
  editedDescription.value = props.description
  isEditing.value = true
}

const cancelEditing = () => {
  editedDescription.value = props.description
  isEditing.value = false
}

const saveDescription = () => {
  const description = sanitizeRichText(editedDescription.value).trim()

  if (props.isSaving || descriptionValidationMessage.value || !hasMeaningfulText(description)) {
    return
  }

  emit('save', description)
}
const closeEditor = () => {
  isEditing.value = false
}

defineExpose({
  closeEditor,
})
</script>

<template>
  <section class="space-y-4">
    <p class="text-gray-800 font-semibold">Description:</p>

    <div class="min-h-48">
      <Transition name="description-mode" mode="out-in">
        <!-- Display mode -->
        <div v-if="!isEditing" key="display">
          <div
            v-if="description"
            class="min-h-48 cursor-pointer rounded-md p-3 text-sm leading-5 transition-colors hover:bg-slate-100"
            @click="startEditing"
          >
            <div
              ref="descriptionContent"
              class="description-content text-sm leading-5"
              :class="{
                'description-content--collapsed': !isDescriptionExpanded,
                'description-content--faded': hasDescriptionOverflow && !isDescriptionExpanded,
              }"
              v-html="safeDescription"
            />

            <button
              v-if="hasDescriptionOverflow"
              type="button"
              class="mt-3 text-sm font-medium text-primary hover:underline"
              :aria-expanded="isDescriptionExpanded"
              @click.stop="isDescriptionExpanded = !isDescriptionExpanded"
            >
              {{ isDescriptionExpanded ? 'Show less' : 'Show full description' }}
            </button>
          </div>

          <p
            v-else
            class="min-h-48 cursor-pointer text-sm text-muted-foreground hover:text-foreground"
            @click="startEditing"
          >
            Add a description
          </p>
        </div>

        <!-- Editing mode -->
        <div v-else key="editing" class="space-y-3 rounded-lg border border-input p-3">
          <TiptapRichTextEditor
            v-model:content="editedDescription"
            placeholder="Add a description..."
            :max-length="MAX_TICKET_DESCRIPTION_LENGTH"
            editor-class="min-h-32"
            :disabled="isSaving"
            auto-focus
          />

          <p v-if="descriptionValidationMessage" class="text-xs text-destructive" role="alert">
            {{ descriptionValidationMessage }}
          </p>

          <div class="flex justify-end gap-2">
            <Button size="sm" variant="outline" :disabled="isSaving" @click="cancelEditing">
              Cancel
            </Button>

            <Button
              size="sm"
              :disabled="isSaving || Boolean(descriptionValidationMessage)"
              @click="saveDescription"
            >
              {{ isSaving ? 'Saving...' : 'Save' }}
            </Button>
          </div>
        </div>
      </Transition>
    </div>

    <slot />
  </section>
</template>

<style scoped>
.description-content--collapsed {
  max-height: 10rem;
  overflow: hidden;
}

.description-content--faded {
  -webkit-mask-image: linear-gradient(to bottom, black 0%, black 78%, transparent 100%);
  mask-image: linear-gradient(to bottom, black 0%, black 78%, transparent 100%);
}

.description-content {
  overflow-wrap: anywhere;
}

.description-content :deep(pre) {
  max-width: 100%;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.description-mode-enter-active,
.description-mode-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.description-mode-enter-from,
.description-mode-leave-to {
  opacity: 0;
  transform: translateY(0.25rem);
}

.description-content :deep(p) {
  margin: 0 0 0.5rem;
}

.description-content :deep(p:last-child) {
  margin-bottom: 0;
}

.description-content :deep(ul),
.description-content :deep(ol) {
  margin: 0.5rem 0;
  padding-left: 1.5rem;
}

.description-content :deep(ul),
.description-content :deep(ol > li[data-list='bullet']) {
  list-style-type: disc;
}

.description-content :deep(ol),
.description-content :deep(ol > li[data-list='ordered']) {
  list-style-type: decimal;
}

.description-content :deep(.ql-ui) {
  display: none;
}

@media (prefers-reduced-motion: reduce) {
  .description-mode-enter-active,
  .description-mode-leave-active {
    transition: none;
  }
}
</style>
