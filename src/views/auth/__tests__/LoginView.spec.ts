import { flushPromises, mount } from '@vue/test-utils'
import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { useAuth } from '@/lib/auth'
import { handlers } from '@/mocks/handlers'
import LoginView from '../LoginView.vue'

const server = setupServer(...handlers)

beforeAll(() => server.listen())
afterAll(() => server.close())
beforeEach(() => useAuth().logout())

function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/login', component: LoginView },
      { path: '/', component: { template: '<p>home</p>' } },
      { path: '/register', component: { template: '<p>register</p>' } },
    ],
  })
}

describe('LoginView', () => {
  it('shows the server message for wrong credentials', async () => {
    const router = makeRouter()
    await router.push('/login')
    const wrapper = mount(LoginView, { global: { plugins: [router] } })

    await wrapper.find('input[type=email]').setValue('owner@demo.test')
    await wrapper.find('input[type=password]').setValue('wrong')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('[role=alert]').text()).toContain('do not match')
  })

  it('signs in and goes to the requested page', async () => {
    const router = makeRouter()
    await router.push('/login?redirect=/')
    const wrapper = mount(LoginView, { global: { plugins: [router] } })

    await wrapper.find('input[type=email]').setValue('owner@demo.test')
    await wrapper.find('input[type=password]').setValue('password')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(useAuth().state.user?.name).toBe('Selin Demir')
    expect(router.currentRoute.value.path).toBe('/')
  })
})
