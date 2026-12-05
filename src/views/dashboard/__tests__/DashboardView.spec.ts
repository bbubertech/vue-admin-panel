import { flushPromises, mount } from '@vue/test-utils'
import { setupServer } from 'msw/node'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { useAuth } from '@/lib/auth'
import { handlers } from '@/mocks/handlers'
import DashboardView from '../DashboardView.vue'

const server = setupServer(...handlers)

beforeAll(async () => {
  server.listen()
  await useAuth().login('owner@demo.test', 'password')
})
afterAll(() => server.close())

describe('DashboardView', () => {
  it('shows plan usage and recent activity', async () => {
    const wrapper = mount(DashboardView)
    await flushPromises()

    expect(wrapper.text()).toContain('Growth plan')
    expect(wrapper.findAll('[role=meter]')).toHaveLength(2)
    expect(wrapper.findAll('ol li')).toHaveLength(8)
    expect(wrapper.text()).toContain('Selin Demir')
  })
})
