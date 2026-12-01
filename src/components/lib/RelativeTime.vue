<script setup lang="ts">
import { computed } from 'vue'
import { useRelativeTimeClock } from '@/composable/useRelativeTimeClock'
import { formatExactTimestamp, formatRelativeTime } from '@/utils/formatRelativeTime'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui'

const props = defineProps<{
  timestamp: string | null | undefined
}>()


const now = useRelativeTimeClock()
const relativeText = computed(() => formatRelativeTime(props.timestamp, now.value))
const exactText = computed(() => formatExactTimestamp(props.timestamp))
const exactDate = computed(() =>
  exactText.value && props.timestamp
    ? new Intl.DateTimeFormat(undefined, {
        dateStyle: 'long',
      }).format(new Date(props.timestamp))
    : '',
)
const exactTime = computed(() =>
  exactText.value && props.timestamp
    ? new Intl.DateTimeFormat(undefined, {
        timeStyle: 'short',
      }).format(new Date(props.timestamp))
    : '',
)
</script>

<template>
  <Tooltip v-if="exactText">
    <TooltipTrigger as-child>
      <time
        :datetime="timestamp ?? undefined"
        :aria-label="`${relativeText}, ${exactText}`"
        tabindex="0"
        class="cursor-help"
      >
        {{ relativeText }}
      </time>
    </TooltipTrigger>
    <TooltipContent class="px-3 py-2 text-center text-sm">
      <span class="block font-medium">{{ exactDate }}</span>
      <span class="block text-xs opacity-80">{{ exactTime }}</span>
    </TooltipContent>
  </Tooltip>
  <time v-else>{{ relativeText }}</time>
</template>
