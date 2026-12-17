<script setup lang="ts">
import { ref } from 'vue'
import { Send } from 'lucide-vue-next'
import UIImagePreview from '@/components/lib/UIImagePreview.vue'
import TiptapRichTextEditor from '../TiptapRichTextEditor.vue'
import { hasMeaningfulText } from '@/utils/textChecker'
import { MAX_COMMENT_LENGTH } from '@/constants/comment'
import { Button } from '@/components/ui'

const props = defineProps<{
  content: string
  isSubmitting: boolean
}>()

const emit = defineEmits<{
  'update:content': [content: string]
  submit: []
}>()

const attachments = defineModel<File[]>('attachments', { default: () => [] })
const characterCount = ref(0)

const cancelDraft = () => {
  if (props.isSubmitting) return

  emit('update:content', '')
  attachments.value = []
  characterCount.value = 0
}
</script>

<template>
  <div class="overflow-hidden rounded-xl border border-input bg-background">
    <TiptapRichTextEditor
      :content="props.content"
      :disabled="props.isSubmitting"
      placeholder="Write a comment..."
      :max-length="MAX_COMMENT_LENGTH"
      constrain-height
      editor-class="min-h-24"
      @update:content="emit('update:content', $event)"
      @character-count="characterCount = $event"
    >
      <template #toolbar-end>
        <slot name="toolbar-end" />
      </template>
      <template #attachments>
        <UIImagePreview v-model="attachments" multiple :disabled="props.isSubmitting" />
      </template>
    </TiptapRichTextEditor>

    <div class="flex items-center justify-end gap-2 px-4 pb-3">
      <Button
        v-if="hasMeaningfulText(props.content) || attachments.length > 0"
        type="button"
        aria-label="Cancel comment draft"
        :disabled="props.isSubmitting"
        size="sm"
        variant="outline"
        class="h-9"
        @click="cancelDraft"
      >
        Cancel
      </Button>

      <button
        type="button"
        aria-label="Submit comment"
        :disabled="
          props.isSubmitting ||
          characterCount >= MAX_COMMENT_LENGTH ||
          (!hasMeaningfulText(props.content) && attachments.length === 0)
        "
        class="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        @click="emit('submit')"
      >
        <Send class="h-4 w-4" />
      </button>
    </div>
  </div>
</template>
