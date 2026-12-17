import { defineComponent, h, nextTick, onMounted, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { useTicketDescriptionExpandable } from './useTicketDescriptionExpandable'

describe('useExpandableContent', () => {
  it('keeps the expanded state when the content element is temporarily removed', async () => {
    const contentNode = document.createElement('div')

    const Harness = defineComponent({
      setup() {
        const source = ref('long description')
        const { contentElement, isExpanded, hasOverflow } = useTicketDescriptionExpandable(source)
        const isEditing = ref(false)

        onMounted(() => {
          contentElement.value = contentNode
          isExpanded.value = true
          hasOverflow.value = true
        })

        return () =>
          h('div', [
            !isEditing.value && hasOverflow.value
              ? h(
                  'button',
                  { onClick: () => (isExpanded.value = !isExpanded.value) },
                  isExpanded.value ? 'Show less' : 'Show full description',
                )
              : null,
            h(
              'button',
              {
                onClick: () => {
                  isEditing.value = true
                  contentElement.value = null
                },
              },
              'Edit',
            ),
            h(
              'button',
              {
                onClick: () => {
                  isEditing.value = false
                  contentElement.value = contentNode
                },
              },
              'Cancel',
            ),
          ])
      },
    })

    const wrapper = mount(Harness)
    await nextTick()
    expect(wrapper.get('button:nth-of-type(1)').text()).toBe('Show less')
    await wrapper.get('button:nth-of-type(2)').trigger('click')
    expect(wrapper.find('button').text()).not.toBe('Show less')

    await wrapper.get('button:nth-of-type(2)').trigger('click')
    await nextTick()
    expect(wrapper.get('button:nth-of-type(1)').text()).toBe('Show less')

    wrapper.unmount()
  })
})
