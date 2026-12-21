<script setup lang="ts">
import ImageUploadDialog from '@/components/lib/ImageUploadDialog.vue'
import {
  Button,
  Field,
  FieldGroup,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import {
  MAX_TICKET_IMAGE_ATTACHMENTS,
  MAX_TICKET_SUBJECT_LENGTH,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_TYPES,
  MAX_TICKET_DESCRIPTION_LENGTH,
} from '@/constants/ticket'
import { getPriorityStyles } from '@/utils/priorityStyles'
import type { TicketFormValidation } from '@/types/ticket.ts'
import { LoaderCircle } from 'lucide-vue-next'
import { computed, ref } from 'vue'
import UIImagePreview from '../lib/UIImagePreview.vue'
import TiptapRichTextEditor from './TiptapRichTextEditor.vue'

const props = defineProps<{
  subject: string
  description: string
  category: string
  priority: string
  type: string
  images: File[]
  isSaving: boolean
  v$: TicketFormValidation
}>()

const emit = defineEmits<{
  'update:subject': [value: string]
  'update:description': [value: string]
  'update:category': [value: string]
  'update:priority': [value: string]
  'update:type': [value: string]
  'update:images': [value: File[]]
  submit: []
  cancel: []
}>()

const updateDescription = (content: string) => {
  emit('update:description', content)
  props.v$.description.$touch()
}

const updateSubject = (value: string | number) => {
  emit('update:subject', String(value))
  props.v$.subject.$touch()
}

const subjectCharacterCountClass = computed(() => {
  if (props.v$.subject.$error || props.subject.length >= MAX_TICKET_SUBJECT_LENGTH) {
    return 'text-red-500'
  }
  if (props.subject.length >= MAX_TICKET_SUBJECT_LENGTH * 0.9) {
    return 'text-amber-600 dark:text-amber-400'
  }
  return 'text-muted-foreground'
})

const imagesModel = computed({
  get: () => props.images,
  set: (value) => emit('update:images', Array.isArray(value) ? value : []),
})
const isImageDialogOpen = ref(false)
const stagedImages = ref<File[]>([])

const openImageDialog = () => {
  stagedImages.value = [...imagesModel.value]
  isImageDialogOpen.value = true
}

const cancelImageDialog = () => {
  stagedImages.value = []
}

const saveImages = () => {
  imagesModel.value = [...stagedImages.value]
  stagedImages.value = []
  isImageDialogOpen.value = false
}
</script>

<template>
  <form class="flex h-full min-h-0 flex-col" @submit.prevent="emit('submit')">
    <div class="min-h-0 flex-1 overflow-y-auto">
      <div class="px-2 pt-1 pb-5">
        <FieldGroup class="gap-5">
          <!-- Subject -->
          <Field class="gap-2">
            <FieldLabel for="subject" class="font-medium text-slate-700"> Subject </FieldLabel>

            <div class="relative">
              <Input
                id="subject"
                :model-value="props.subject"
                @update:model-value="updateSubject"
                placeholder="e.g. Unable to access my account"
                class="border-slate-200 pr-20 focus-visible:border-blue-500 focus-visible:ring-blue-500 focus-visible:ring-[1.5px]"
                :class="{
                  'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500':
                    props.v$.subject.$error,
                }"
                @blur="props.v$.subject.$touch"
              />
              <span
                class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs"
                :class="subjectCharacterCountClass"
                :aria-label="`${props.subject.length} of ${MAX_TICKET_SUBJECT_LENGTH} characters`"
                aria-live="polite"
              >
                {{ props.subject.length }}/{{ MAX_TICKET_SUBJECT_LENGTH }}
              </span>
            </div>

            <p v-if="props.v$.subject.$error" class="text-xs text-red-500">
              {{ props.v$.subject.$errors[0]?.$message }}
            </p>
          </Field>

          <!-- Description -->
          <Field class="gap-2">
            <FieldLabel for="description" class="font-medium text-slate-700">
              Description
            </FieldLabel>

            <div
              class="min-h-32 rounded-md border focus-within:ring-[1.5px]"
              :class="
                props.v$.description.$error
                  ? 'border-red-500 focus-within:ring-red-500'
                  : 'border-slate-200 focus-within:border-blue-500 focus-within:ring-blue-500'
              "
            >
              <!-- You can pass [constrain-height] as props to the TiptapRichTextEditor if you don't want
            the text editor to expand. -->
              <TiptapRichTextEditor
                id="description"
                :content="props.description"
                @update:content="updateDescription"
                placeholder="Describe what happened and what you were trying to do..."
                :max-length="MAX_TICKET_DESCRIPTION_LENGTH"
                editor-class="min-h-32"
                @blur="props.v$.description.$touch"
              />
            </div>

            <p class="text-xs text-slate-500">
              Include any details that could help us understand the issue.
            </p>

            <p v-if="props.v$.description.$error" class="text-xs text-red-500">
              {{ props.v$.description.$errors[0]?.$message }}
            </p>
          </Field>

          <!-- Images -->
          <Field class="gap-2">
            <FieldLabel for="images" class="font-medium text-slate-700"> Images </FieldLabel>

            <Button
              type="button"
              variant="outline"
              :disabled="props.isSaving"
              @click="openImageDialog"
            >
              Add images
              <span v-if="imagesModel.length"
                >({{ imagesModel.length }}/{{ MAX_TICKET_IMAGE_ATTACHMENTS }})</span
              >
            </Button>

            <UIImagePreview v-if="imagesModel.length" v-model="imagesModel" multiple class="mt-3" />

            <ImageUploadDialog
              v-model:open="isImageDialogOpen"
              v-model:files="stagedImages"
              title="Add ticket images"
              description="Add up to five images. Each image can be up to 5 MB."
              :max-size="5"
              :max-files="MAX_TICKET_IMAGE_ATTACHMENTS"
              :disabled="props.isSaving"
              confirm-label="Done"
              @cancel="cancelImageDialog"
              @confirm="saveImages"
            />
          </Field>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <!-- Category -->
            <Field class="min-w-0 gap-2">
              <FieldLabel for="category" class="font-medium text-slate-700"> Category </FieldLabel>

              <Select
                :model-value="props.category"
                name="category"
                @update:model-value="
                  (value) => {
                    emit('update:category', String(value))
                    props.v$.category.$touch()
                  }
                "
              >
                <SelectTrigger
                  id="category"
                  class="w-full border-slate-200"
                  :class="{ 'border-red-500 focus:ring-red-500': props.v$.category.$error }"
                >
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem
                    v-for="option in TICKET_CATEGORIES"
                    :key="option.value"
                    :value="option.value"
                  >
                    {{ option.label }}
                  </SelectItem>
                </SelectContent>
              </Select>

              <p v-if="props.v$.category.$error" class="text-xs text-red-500">
                {{ props.v$.category.$errors[0]?.$message }}
              </p>
            </Field>

            <!-- Priority -->
            <Field class="min-w-0 gap-2">
              <FieldLabel for="priority" class="font-medium text-slate-700"> Priority </FieldLabel>

              <Select
                :model-value="props.priority"
                name="priority"
                @update:model-value="
                  (value) => {
                    emit('update:priority', String(value))
                    props.v$.priority.$touch()
                  }
                "
              >
                <SelectTrigger
                  id="priority"
                  :class="[
                    'w-full border-slate-200',
                    props.priority.trim() ? getPriorityStyles(props.priority) : '',
                    { 'border-red-500 focus:ring-red-500': props.v$.priority.$error },
                  ]"
                >
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem
                    v-for="option in TICKET_PRIORITIES"
                    :key="option.value"
                    :value="option.value"
                  >
                    <span
                      class="rounded-full px-2 py-0.5 text-xs font-medium"
                      :class="getPriorityStyles(option.value)"
                    >
                      {{ option.label }}
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>

              <p v-if="props.v$.priority.$error" class="text-xs text-red-500">
                {{ props.v$.priority.$errors[0]?.$message }}
              </p>
            </Field>

            <!-- Type -->
            <Field class="min-w-0 gap-2">
              <FieldLabel for="type" class="font-medium text-slate-700"> Type </FieldLabel>

              <Select
                :model-value="props.type"
                name="type"
                @update:model-value="
                  (value) => {
                    emit('update:type', String(value))
                    props.v$.type.$touch()
                  }
                "
              >
                <SelectTrigger
                  id="type"
                  class="w-full border-slate-200"
                  :class="{ 'border-red-500 focus:ring-red-500': props.v$.type.$error }"
                >
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem
                    v-for="option in TICKET_TYPES"
                    :key="option.value"
                    :value="option.value"
                  >
                    {{ option.label }}
                  </SelectItem>
                </SelectContent>
              </Select>

              <p v-if="props.v$.type.$error" class="text-xs text-red-500">
                {{ props.v$.type.$errors[0]?.$message }}
              </p>
            </Field>
          </div>
        </FieldGroup>
      </div>
    </div>

    <!-- Actions -->
    <div
      class="mt-2 flex shrink-0 flex-col-reverse gap-2 border-t border-slate-100 bg-white pt-5 sm:flex-row sm:justify-end"
    >
      <Button
        type="button"
        variant="outline"
        class="w-full border-slate-200 sm:w-auto"
        @click="emit('cancel')"
      >
        Cancel
      </Button>

      <Button
        type="submit"
        :disabled="props.isSaving || props.v$.$invalid"
        class="w-full sm:w-auto"
      >
        <LoaderCircle v-if="props.isSaving" class="mr-2 size-4 animate-spin" />
        {{ props.isSaving ? 'Creating...' : 'Create Ticket' }}
      </Button>
    </div>
  </form>
</template>
