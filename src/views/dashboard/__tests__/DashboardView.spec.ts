import { flushPromises, mount } from '@vue/test-utils'
import { setupServer } from 'msw/node'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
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
  it('leads with a sentence about the plan, then rulers and a logbook by day', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }],
    })
    const wrapper = mount(DashboardView, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.get('h1').text()).toMatch(/customers and \d+ people on the team/)
    expect(wrapper.text()).toContain('Growth plan')
    expect(wrapper.findAll('[role=meter]')).toHaveLength(2)
    expect(wrapper.findAll('[data-entry]')).toHaveLength(8)
    expect(wrapper.findAll('h3').length).toBeGreaterThan(0)
    expect(wrapper.text()).toContain('Selin Demir')
  })
})
