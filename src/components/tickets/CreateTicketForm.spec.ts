import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import CreateTicketForm from './CreateTicketForm.vue'

const ButtonStub = defineComponent({
  props: {
    type: { type: String, default: 'button' },
    disabled: { type: Boolean, default: false },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h('button', { ...attrs, type: props.type, disabled: props.disabled }, slots.default?.())
  },
})

const TiptapStub = defineComponent({
  name: 'TiptapRichTextEditor',
  props: {
    constrainHeight: { type: Boolean, default: false },
  },
  emits: ['update:content', 'blur'],
  setup() {
    return () => h('div')
  },
})

describe('CreateTicketForm', () => {
  it('disables ticket creation when the description validation error is visible', () => {
    const field = (error = false) => ({
      $error: error,
      $errors: [],
      $touch: vi.fn<() => void>(),
    })
    const wrapper = mount(CreateTicketForm, {
      props: {
        subject: '',
        description: '',
        category: '',
        priority: '',
        type: '',
        images: [],
        isSaving: false,
        v$: {
          subject: field(true),
          description: field(true),
          category: field(),
          priority: field(),
          type: field(),
        },
      },
      global: {
        stubs: {
          Button: ButtonStub,
          TiptapRichTextEditor: TiptapStub,
        },
      },
    })

    expect(wrapper.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    expect(wrapper.get('#priority').classes()).not.toContain('bg-slate-200')

    const scrollArea = wrapper.get('form > div.overflow-y-auto')
    expect(scrollArea.element.querySelector('button[type="submit"]')).toBeNull()
    expect(wrapper.get('form > div.border-t button[type="submit"]')).toBeDefined()

    const subjectClasses = wrapper.get('#subject').classes()
    expect(subjectClasses).toContain('focus-visible:ring-[1.5px]')
    expect(subjectClasses).not.toContain('focus-visible:ring-3')
    expect(subjectClasses).toContain('focus-visible:border-red-500')
    expect(subjectClasses).toContain('focus-visible:ring-red-500')

    const editorElement = wrapper.findComponent(TiptapStub).element
    expect(wrapper.findComponent(TiptapStub).props('constrainHeight')).toBe(true)
    expect(editorElement.parentElement?.classList.contains('border-red-500')).toBe(true)
    expect(editorElement.parentElement?.classList.contains('focus-within:ring-[1.5px]')).toBe(true)
    expect(editorElement.parentElement?.classList.contains('focus-within:ring-red-500')).toBe(true)
    wrapper.unmount()
  })

  it('touches description validation as soon as the editor content changes', () => {
    const descriptionTouch = vi.fn<() => void>()
    const field = (error = false) => ({
      $error: error,
      $errors: [],
      $touch: vi.fn<() => void>(),
    })
    const description = { ...field(), $touch: descriptionTouch }
    const wrapper = mount(CreateTicketForm, {
      props: {
        subject: '',
        description: '',
        category: '',
        priority: '',
        type: '',
        images: [],
        isSaving: false,
        v$: {
          subject: field(),
          description,
          category: field(),
          priority: field(),
          type: field(),
        },
      },
      global: {
        stubs: {
          Button: ButtonStub,
          TiptapRichTextEditor: TiptapStub,
        },
      },
    })

    expect(wrapper.get('#subject').classes()).toContain('focus-visible:ring-blue-500')
    const editorElement = wrapper.findComponent(TiptapStub).element
    expect(editorElement.parentElement?.classList.contains('focus-within:border-blue-500')).toBe(
      true,
    )
    expect(editorElement.parentElement?.classList.contains('focus-within:ring-blue-500')).toBe(true)

    wrapper.findComponent(TiptapStub).vm.$emit('update:content', '<p>typed text</p>')

    expect(descriptionTouch).toHaveBeenCalledOnce()
    expect(wrapper.emitted('update:description')).toEqual([['<p>typed text</p>']])
    wrapper.unmount()
  })

  it('touches subject validation as soon as the input changes', async () => {
    const subjectTouch = vi.fn<() => void>()
    const field = (error = false) => ({
      $error: error,
      $errors: [],
      $touch: vi.fn<() => void>(),
    })
    const subject = { ...field(), $touch: subjectTouch }
    const wrapper = mount(CreateTicketForm, {
      props: {
        subject: '',
        description: '',
        category: '',
        priority: '',
        type: '',
        images: [],
        isSaving: false,
        v$: {
          subject,
          description: field(),
          category: field(),
          priority: field(),
          type: field(),
        },
      },
      global: {
        stubs: {
          Button: ButtonStub,
          TiptapRichTextEditor: TiptapStub,
        },
      },
    })

    await wrapper.get('#subject').setValue('Subject')

    expect(subjectTouch).toHaveBeenCalledOnce()
    expect(wrapper.emitted('update:subject')).toEqual([['Subject']])
    wrapper.unmount()
  })
})
