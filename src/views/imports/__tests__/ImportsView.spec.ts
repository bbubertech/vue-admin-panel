import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import ImportsView from '../ImportsView.vue'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const plan = {
  data: { plan: null, features: { bulk_import: { enabled: true, limit: null, used: null } } },
}

function job(
  processed: number,
  status: string,
  errors: { line: number; messages: string[] }[] = [],
) {
  return {
    data: {
      id: 7,
      status,
      progress: Math.floor((processed / 3) * 100),
      total_rows: 3,
      processed_rows: processed,
      failed_rows: errors.length,
      errors,
    },
  }
}

async function mountView() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: ImportsView }],
  })
  const wrapper = mount(ImportsView, { global: { plugins: [router] } })
  await flushPromises()
  return wrapper
}

function chooseFile(wrapper: Awaited<ReturnType<typeof mountView>>, file: File) {
  const input = wrapper.get('input[type=file]')
  Object.defineProperty(input.element, 'files', { value: [file] })
  return input.trigger('change')
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('ImportsView', () => {
  it('uploads a CSV, polls until done and lists rows that failed', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const bad = [{ line: 3, messages: ['The name field is required.'] }]
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(json(plan))
      .mockResolvedValueOnce(json(job(0, 'pending'), 202))
      .mockResolvedValueOnce(json(job(1, 'processing')))
      .mockResolvedValueOnce(json(job(3, 'completed', bad)))
    vi.stubGlobal('fetch', fetch)

    const wrapper = await mountView()
    await chooseFile(wrapper, new File(['name\nAda\n'], 'customers.csv', { type: 'text/csv' }))
    await wrapper
      .findAll('button')
      .find((b) => b.text() === 'Start import')!
      .trigger('click')
    await flushPromises()
    await vi.advanceTimersByTimeAsync(1100)
    await flushPromises()

    expect(fetch.mock.calls[1]?.[0]).toMatch(/\/customers\/import$/)
    expect(fetch.mock.calls[1]?.[1].body).toBeInstanceOf(FormData)
    expect(fetch.mock.calls[3]?.[0]).toMatch(/\/imports\/7$/)
    expect(wrapper.text()).toContain('Import finished')
    expect(wrapper.text()).toContain('2 customers imported')
    expect(wrapper.text()).toContain('1 row needs fixing')
    expect(wrapper.get('tbody tr').text()).toContain('The name field is required.')
  })

  it('refuses files that are not CSV', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(plan)))
    const wrapper = await mountView()

    await chooseFile(wrapper, new File(['x'], 'list.xlsx'))

    expect(wrapper.get('[role=alert]').text()).toContain('.csv')
  })

  it('points to the plan page when the plan has no bulk import', async () => {
    const starter = {
      data: { plan: null, features: { bulk_import: { enabled: false, limit: null, used: null } } },
    }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(starter)))

    const wrapper = await mountView()

    expect(wrapper.text()).toContain('Your plan does not include bulk import.')
    expect(wrapper.find('input[type=file]').exists()).toBe(false)
  })
})
