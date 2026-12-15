<script setup lang="ts">
import { Send } from 'lucide-vue-next'
import UIImagePreview from '@/components/lib/UIImagePreview.vue'
import TiptapRichTextEditor from '../TiptapRichTextEditor.vue'
import { hasMeaningfulText } from '@/utils/textChecker'

const props = defineProps<{
  content: string
  isSubmitting: boolean
}>()

const emit = defineEmits<{
  'update:content': [content: string]
  submit: []
}>()

const attachments = defineModel<File[]>('attachments', { default: () => [] })
</script>

<template>
  <div class="overflow-hidden rounded-xl border border-input bg-background">
    <TiptapRichTextEditor
      :content="props.content"
      :disabled="props.isSubmitting"
      placeholder="Write a comment..."
      editor-class="min-h-24"
      @update:content="emit('update:content', $event)"
    >
      <template #toolbar-end>
        <slot name="toolbar-end" />
      </template>
      <template #attachments>
        <UIImagePreview v-model="attachments" multiple :disabled="props.isSubmitting" />
      </template>
    </TiptapRichTextEditor>

    <div class="flex justify-end px-4 pb-3">
      <button
        type="button"
        aria-label="Submit comment"
        :disabled="
          props.isSubmitting || (!hasMeaningfulText(props.content) && attachments.length === 0)
        "
        class="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        @click="emit('submit')"
      >
        <Send class="h-4 w-4" />
      </button>
    </div>
  </div>
</template>
