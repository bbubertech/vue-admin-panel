import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/api'
import SchemaForm from '../SchemaForm.vue'

const fields = [
  { name: 'name', label: 'Name', required: true },
  { name: 'email', label: 'Email', type: 'email' as const },
]

describe('SchemaForm', () => {
  it('disables submit until something changes and then submits the values', async () => {
    const wrapper = mount(SchemaForm, {
      props: { fields, initial: { name: '', email: '' }, submitLabel: 'Save' },
    })
    const submit = wrapper.get('button[type=submit]')
    expect(submit.attributes('disabled')).toBeDefined()

    await wrapper.findAll('input')[0]!.setValue('Ada')
    expect(submit.attributes('disabled')).toBeUndefined()

    await wrapper.get('form').trigger('submit')
    expect(wrapper.emitted('submit')?.[0]).toEqual([{ name: 'Ada', email: '' }])
  })

  it('puts server errors under the matching field', () => {
    const error = new ApiError(422, 'Invalid', { email: ['The email has already been taken.'] })
    const wrapper = mount(SchemaForm, {
      props: { fields, initial: { name: 'A', email: 'a@b.c' }, submitLabel: 'Save', error },
    })

    expect(wrapper.text()).toContain('The email has already been taken.')
    expect(wrapper.findAll('input')[1]!.attributes('aria-invalid')).toBe('true')
    expect(wrapper.find('[role=alert]').exists()).toBe(false)
  })

  it('marks optional fields', () => {
    const wrapper = mount(SchemaForm, {
      props: { fields, initial: { name: '', email: '' }, submitLabel: 'Save' },
    })

    expect(wrapper.findAll('label')[1]!.text()).toContain('(optional)')
  })
})
