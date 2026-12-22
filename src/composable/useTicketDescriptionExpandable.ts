import { nextTick, onBeforeUnmount, ref, watch, type WatchSource } from 'vue'

export function useTicketDescriptionExpandable<T>(source: WatchSource<T>) {
  const contentElement = ref<HTMLElement | null>(null)
  const isExpanded = ref(false)
  const hasOverflow = ref(false)
  let resizeObserver: ResizeObserver | null = null

  const measureOverflow = () => {
    const element = contentElement.value
    if (!element || isExpanded.value) return

    hasOverflow.value = element.scrollHeight > element.clientHeight
  }

  watch(
    contentElement,
    (element, previousElement) => {
      if (previousElement) resizeObserver?.unobserve(previousElement)

      if (!element) return

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver ??= new ResizeObserver(measureOverflow)
        resizeObserver.observe(element)
      }

      void nextTick(measureOverflow)
    },
    { flush: 'post' },
  )

  watch(source, async () => {
    isExpanded.value = false
    await nextTick()

    if (!contentElement.value) {
      hasOverflow.value = false
      return
    }

    measureOverflow()
  })

  onBeforeUnmount(() => resizeObserver?.disconnect())

  return { contentElement, isExpanded, hasOverflow }
}
