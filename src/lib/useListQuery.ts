import { computed, ref, watch, type Ref } from 'vue'
import { useRoute, useRouter, type LocationQuery } from 'vue-router'

/**
 * Keeps a list's search, filters, sort and page in the URL, so a filtered view
 * survives a reload and can be shared as a link.
 */
export function useListQuery<F extends Record<string, string>>(filterDefaults: F) {
  const route = useRoute()
  const router = useRouter()

  function read(query: LocationQuery, key: string, fallback = ''): string {
    const value = query[key]
    return typeof value === 'string' ? value : fallback
  }

  const search = ref(read(route.query, 'search'))
  const filters = ref({ ...filterDefaults }) as Ref<F>
  for (const key of Object.keys(filterDefaults)) {
    ;(filters.value as Record<string, string>)[key] = read(route.query, key, filterDefaults[key])
  }
  const page = ref(Number(read(route.query, 'page', '1')) || 1)

  const params = computed(() => ({
    search: search.value.trim() || undefined,
    page: page.value > 1 ? page.value : undefined,
    ...Object.fromEntries(
      Object.entries(filters.value).map(([k, v]) => [k, v === filterDefaults[k] ? undefined : v]),
    ),
  }))

  // A new search or filter starts again from page 1.
  watch([search, filters], () => (page.value = 1), { deep: true })

  watch(params, (value) => {
    const query = Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined))
    void router.replace({ query: query as Record<string, string> })
  })

  return { search, filters, page, params }
}

/** Debounce a value, for search boxes that should not fire on every key press. */
export function debounced<T>(source: () => T, wait = 300): Ref<T> {
  const value = ref(source()) as Ref<T>
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(source, (next) => {
    clearTimeout(timer)
    timer = setTimeout(() => (value.value = next), wait)
  })
  return value
}
