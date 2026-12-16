import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import type { CreateTicketInput } from '@/types/ticket'
import { useCreateTicket } from './useCreateTicketForm'

function createForm() {
  const saveTicket = vi.fn<(_ticket: CreateTicketInput, _images: File[]) => Promise<null>>(
    async (_ticket: CreateTicketInput, _images: File[]) => null,
  )
  let form!: ReturnType<typeof useCreateTicket>

  const wrapper = mount(
    defineComponent({
      setup() {
        form = useCreateTicket(saveTicket)
        return () => h('div')
      },
    }),
  )

  form.subject.value = 'Valid subject'
  form.category.value = 'other'
  form.priority.value = 'medium'
  form.type.value = 'question'

  return { form, saveTicket, wrapper }
}

describe('useCreateTicket description validation', () => {
  it('rejects fewer than 10 plain-text characters in rich text', async () => {
    const { form, saveTicket, wrapper } = createForm()
    form.description.value = '<p><strong>123456789</strong></p>'

    await form.v$.value.$validate()

    expect(form.v$.value.description.$errors[0]?.$message).toBe(
      'Description must contain at least 10 characters.',
    )
    expect(await form.createTicket()).toBe(false)
    expect(saveTicket).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('accepts descriptions at both plain-text length boundaries', async () => {
    const { form, wrapper } = createForm()

    form.description.value = `<p><em>${'a'.repeat(10)}</em></p>`
    expect(await form.v$.value.$validate()).toBe(true)

    form.description.value = `<ul><li><strong>${'b'.repeat(5000)}</strong></li></ul>`
    expect(await form.v$.value.$validate()).toBe(true)
    wrapper.unmount()
  })

  it('rejects more than 5000 plain-text characters in rich text', async () => {
    const { form, saveTicket, wrapper } = createForm()
    form.description.value = `<p>${'a'.repeat(5001)}</p>`

    await form.v$.value.$validate()

    expect(form.v$.value.description.$errors[0]?.$message).toBe(
      'Description cannot exceed 5000 characters.',
    )
    expect(form.description.value).toHaveLength(5008)
    expect(await form.createTicket()).toBe(false)
    expect(saveTicket).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
