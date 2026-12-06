import { flushPromises, mount } from '@vue/test-utils'
import { setupServer } from 'msw/node'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAuth } from '@/lib/auth'
import { handlers } from '@/mocks/handlers'
import CustomersView from '../CustomersView.vue'

const server = setupServer(...handlers)

beforeAll(async () => {
  server.listen()
  await useAuth().login('owner@demo.test', 'password')
})
afterAll(() => server.close())

async function mountAt(url: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/customers', component: CustomersView }],
  })
  await router.push(url)
  const wrapper = mount(CustomersView, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

describe('CustomersView', () => {
  it('lists the first page of customers', async () => {
    const { wrapper } = await mountAt('/customers')

    expect(wrapper.findAll('tbody tr')).toHaveLength(25)
    expect(wrapper.text()).toContain('1–25 of 64')
  })

  it('reads the search from the URL and filters', async () => {
    const { wrapper } = await mountAt('/customers?search=Ege%20Lojistik')

    const rows = wrapper.findAll('tbody tr')
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((row) => row.text().includes('Ege Lojistik'))).toBe(true)
  })

  it('writes the page to the URL when paging', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const { wrapper, router } = await mountAt('/customers')

    await wrapper.findAll('nav button').at(-1)!.trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.query.page).toBe('2')
    expect(wrapper.text()).toContain('26–50 of 64')
    vi.useRealTimers()
  })
})
