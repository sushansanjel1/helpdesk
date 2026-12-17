import { defineComponent, h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { MAX_COMMENT_LENGTH } from '@/constants/comment'
import CommentEditor from './CommentEditor.vue'

const TiptapStub = defineComponent({
  name: 'TiptapRichTextEditor',
  props: {
    maxLength: { type: Number, default: 1000 },
  },
  emits: ['character-count', 'update:content'],
  setup(_, { slots }) {
    return () => h('div', [h('div', slots['toolbar-end']?.()), h('div', slots.attachments?.())])
  },
})

describe('CommentEditor', () => {
  it('disables comment submission when the character limit is reached', async () => {
    const wrapper = mount(CommentEditor, {
      props: {
        content: '<p>Comment text</p>',
        isSubmitting: false,
      },
      global: {
        stubs: {
          TiptapRichTextEditor: TiptapStub,
          UIImagePreview: true,
        },
      },
    })
    const submitButton = wrapper.get('button[aria-label="Submit comment"]')
    const editor = wrapper.findComponent(TiptapStub)

    expect(editor.props('maxLength')).toBe(MAX_COMMENT_LENGTH)
    expect(submitButton.attributes('disabled')).toBeUndefined()

    editor.vm.$emit('character-count', MAX_COMMENT_LENGTH - 1)
    await nextTick()
    expect(submitButton.attributes('disabled')).toBeUndefined()

    editor.vm.$emit('character-count', MAX_COMMENT_LENGTH)
    await nextTick()
    expect(submitButton.attributes('disabled')).toBeDefined()

    wrapper.unmount()
  })

  it('cancels the comment draft and its attachments', async () => {
    const wrapper = mount(CommentEditor, {
      props: {
        content: '<p>Draft comment</p>',
        isSubmitting: false,
        attachments: [new File(['image'], 'attachment.png', { type: 'image/png' })],
      },
      global: {
        stubs: {
          TiptapRichTextEditor: TiptapStub,
          UIImagePreview: true,
        },
      },
    })

    expect(wrapper.findAll('button').map((button) => button.attributes('aria-label'))).toEqual([
      'Cancel comment draft',
      'Submit comment',
    ])

    await wrapper.get('button[aria-label="Cancel comment draft"]').trigger('click')

    expect(wrapper.emitted('update:content')).toEqual([['']])
    expect(wrapper.emitted('update:attachments')).toEqual([[[]]])
    wrapper.unmount()
  })
})
