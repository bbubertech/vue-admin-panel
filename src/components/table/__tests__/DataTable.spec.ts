import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DataTable from '../DataTable.vue'

const columns = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
]

describe('DataTable', () => {
  it('renders rows and a dash for empty values', () => {
    const wrapper = mount(DataTable, {
      props: {
        caption: 'People',
        columns,
        rows: [{ id: 1, name: 'Ada', email: null }],
        empty: 'Nobody here.',
      },
    })

    const cells = wrapper.findAll('tbody td').map((td) => td.text())
    expect(cells).toEqual(['Ada', '—'])
  })

  it('shows the empty text when there are no rows', () => {
    const wrapper = mount(DataTable, {
      props: { caption: 'People', columns, rows: [], empty: 'Nobody here.' },
    })

    expect(wrapper.text()).toContain('Nobody here.')
  })

  it('shows errors as an alert', () => {
    const wrapper = mount(DataTable, {
      props: { caption: 'People', columns, rows: [], empty: '', error: 'Server is down' },
    })

    expect(wrapper.get('[role=alert]').text()).toBe('Server is down')
  })
})
