<script setup lang="ts">
import { computed, ref } from 'vue'
import { Upload } from 'lucide-vue-next'
import { toast } from 'vue-sonner'

interface Props {
  multiple?: boolean
  accept?: string
  maxSize?: number // In MB
  maxFiles?: number
  disabled?: boolean
  existingImageUrls?: Array<string | null>
}

const props = withDefaults(defineProps<Props>(), {
  multiple: true,
  accept: 'image/png, image/jpeg, image/webp, image/gif',
  maxSize: 5,
  maxFiles: 10,
  disabled: false,
  existingImageUrls: () => [],
})

const model = defineModel<File[] | File | null>({
  default: () => [],
})

const isDragging = ref(false)
const isCheckingDuplicates = defineModel<boolean>('isChecking', { default: false })
const inputRef = ref<HTMLInputElement | null>(null)
const errorMessage = ref('')
const remoteImageHashes = new Map<string, Promise<string>>()

const currentFiles = computed<File[]>(() => {
  if (!model.value) return []
  return Array.isArray(model.value) ? model.value : [model.value]
})

const acceptedTypes = computed(() =>
  props.accept
    .split(',')
    .map((type) => type.trim().toLowerCase())
    .filter(Boolean),
)

const acceptedFormats = computed(() => {
  if (!acceptedTypes.value.length) return 'All image formats'

  return acceptedTypes.value
    .map((type) => (type.startsWith('image/') ? type.slice('image/'.length) : type))
    .join(', ')
    .toUpperCase()
})

function isAcceptedType(file: File): boolean {
  const fileType = file.type.toLowerCase()
  const fileName = file.name.toLowerCase()

  if (!acceptedTypes.value.length) return true

  return acceptedTypes.value.some((type) => {
    if (type.startsWith('.')) return fileName.endsWith(type)
    if (type.endsWith('/*')) return fileType.startsWith(type.slice(0, -1))
    return fileType === type
  })
}

function openFilePicker() {
  if (props.disabled || isCheckingDuplicates.value) return
  inputRef.value?.click()
}

function handleDragOver(event: DragEvent) {
  event.preventDefault()
  if (!props.disabled && !isCheckingDuplicates.value) isDragging.value = true
}

function handleDragLeave(event: DragEvent) {
  event.preventDefault()

  const dropzone = event.currentTarget
  if (
    dropzone instanceof HTMLElement &&
    event.relatedTarget instanceof Node &&
    dropzone.contains(event.relatedTarget)
  ) {
    return
  }

  isDragging.value = false
}

function handleDrop(event: DragEvent) {
  event.preventDefault()
  isDragging.value = false

  if (props.disabled || isCheckingDuplicates.value) return

  const files = Array.from(event.dataTransfer?.files ?? [])
  void processFiles(files)
}

function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  const files = Array.from(target.files ?? [])

  void processFiles(files)

  // Allow selecting the same file again
  target.value = ''
}

async function hashBlob(blob: Blob): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure image verification is unavailable in this browser context.')
  }

  const digest = await globalThis.crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function hashRemoteImage(url: string): Promise<string> {
  const cachedHash = remoteImageHashes.get(url)
  if (cachedHash) return cachedHash

  const hashPromise = fetch(url)
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Could not read an existing image (HTTP ${response.status}).`)
      }

      return response.blob()
    })
    .then(hashBlob)

  remoteImageHashes.set(url, hashPromise)
  void hashPromise.catch(() => remoteImageHashes.delete(url))

  return hashPromise
}

async function processFiles(files: File[]) {
  if (!files.length || props.disabled || isCheckingDuplicates.value) return

  isCheckingDuplicates.value = true

  try {
    const validFiles: File[] = []
    const errors: string[] = []

    for (const file of files) {
      if (!file.type.toLowerCase().startsWith('image/')) {
        errors.push(`${file.name} is not an image.`)
        continue
      }

      if (!isAcceptedType(file)) {
        errors.push(`${file.name} has an unsupported image format.`)
        continue
      }

      if (file.size > props.maxSize * 1024 * 1024) {
        errors.push(`${file.name} exceeds ${props.maxSize}MB.`)
        continue
      }

      validFiles.push(file)
    }

    if (validFiles.length === 0) {
      errorMessage.value = errors.join(' ')
      return
    }

    const existingImageUrls = props.existingImageUrls
    if (existingImageUrls.some((url) => !url?.trim())) {
      throw new Error('An existing image could not be checked.')
    }
    const availableImageUrls = existingImageUrls.filter((url): url is string =>
      Boolean(url?.trim()),
    )

    const [existingHashes, selectedHashes, candidateHashes] = await Promise.all([
      Promise.all(availableImageUrls.map(hashRemoteImage)),
      Promise.all(currentFiles.value.map(hashBlob)),
      Promise.all(validFiles.map(hashBlob)),
    ])

    const knownHashes = new Set([...existingHashes, ...selectedHashes])
    const uniqueFiles: File[] = []
    let duplicateCount = 0

    validFiles.forEach((file, index) => {
      const hash = candidateHashes[index]
      if (!hash) return

      if (knownHashes.has(hash)) {
        duplicateCount += 1
        return
      }

      knownHashes.add(hash)
      uniqueFiles.push(file)
    })

    if (duplicateCount > 0) {
      toast.error(
        duplicateCount === 1
          ? 'This image is already attached and was not added.'
          : `${duplicateCount} duplicate images are already attached and were not added.`,
      )
    }

    const availableSlots = props.multiple
      ? Math.max(0, props.maxFiles - currentFiles.value.length)
      : 1
    const acceptedFiles = uniqueFiles.slice(0, availableSlots)

    if (uniqueFiles.length > availableSlots) {
      errors.push(
        props.multiple
          ? `Maximum ${props.maxFiles} images allowed.`
          : 'Only one image can be selected.',
      )
    }

    errorMessage.value = errors.join(' ')

    if (!acceptedFiles.length) return

    const nextFiles = props.multiple ? [...currentFiles.value, ...acceptedFiles] : acceptedFiles
    model.value = props.multiple ? nextFiles : (nextFiles[0] ?? null)
  } catch {
    errorMessage.value = 'Unable to verify duplicates against existing images. Please try again.'
    toast.error(errorMessage.value)
  } finally {
    isCheckingDuplicates.value = false
  }
}
</script>

<template>
  <div class="w-full space-y-3">
    <input
      ref="inputRef"
      type="file"
      :accept="accept"
      :multiple="multiple"
      class="hidden"
      :disabled="disabled || isCheckingDuplicates"
      @click.stop
      @change="handleFileChange"
    />

    <!-- Dropzone -->
    <div
      role="button"
      :tabindex="disabled || isCheckingDuplicates ? -1 : 0"
      :aria-disabled="disabled || isCheckingDuplicates"
      :aria-busy="isCheckingDuplicates"
      aria-label="Choose or drop image files"
      class="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors"
      :class="[
        isDragging && !disabled && !isCheckingDuplicates
          ? 'border-primary bg-primary/5'
          : disabled || isCheckingDuplicates
            ? 'cursor-not-allowed border-muted-foreground/30 bg-muted/20 opacity-50'
            : 'border-muted-foreground/30 bg-muted/20 hover:border-primary/60 hover:bg-muted/40',
      ]"
      @click="openFilePicker"
      @keydown.enter.prevent="openFilePicker"
      @keydown.space.prevent="openFilePicker"
      @dragover="handleDragOver"
      @dragleave="handleDragLeave"
      @drop="handleDrop"
    >
      <div class="mb-3 rounded-full bg-muted p-4">
        <Upload class="size-7" aria-hidden="true" />
      </div>

      <p class="text-sm font-semibold">
        {{
          isCheckingDuplicates
            ? 'Checking for duplicates...'
            : isDragging
              ? 'Drop your images here'
              : 'Drag and drop your images here'
        }}
      </p>

      <p class="mt-1 text-sm text-muted-foreground">
        or
        <span class="font-medium text-primary">browse files</span>
      </p>

      <p class="mt-3 text-xs text-muted-foreground">
        {{ acceptedFormats }} · Max {{ maxSize }}MB per image
        <span v-if="multiple"> · Up to {{ maxFiles }} images</span>
      </p>
    </div>

    <!-- Error -->
    <p v-if="errorMessage" role="alert" class="text-sm text-destructive">
      {{ errorMessage }}
    </p>
  </div>
</template>
