import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import UsageRuler from '../UsageRuler.vue'

describe('UsageRuler', () => {
  it('shows usage against the limit', () => {
    const wrapper = mount(UsageRuler, { props: { label: 'Customers', used: 312, limit: 500 } })

    expect(wrapper.text()).toContain('Customers')
    expect(wrapper.text()).toContain('312')
    expect(wrapper.text()).toContain('of 500')
    expect(wrapper.get('[role="meter"]').attributes('aria-valuemax')).toBe('500')
  })

  it('says unlimited when there is no limit', () => {
    const wrapper = mount(UsageRuler, { props: { label: 'Webhooks', used: 3, limit: null } })

    expect(wrapper.text()).toContain('of unlimited')
  })

  it('highlights usage close to the limit', () => {
    const wrapper = mount(UsageRuler, { props: { label: 'Users', used: 14, limit: 15 } })

    expect(wrapper.find('.text-brick').exists()).toBe(true)
  })
})
