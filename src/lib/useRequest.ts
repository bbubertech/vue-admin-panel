import { onScopeDispose, ref, shallowRef, watch, type WatchSource } from 'vue'
import { ApiError } from './api'

/**
 * Load data and keep loading / error state next to it. Re-runs when a source changes
 * and aborts the previous request, so a fast typist never sees stale results.
 */
export function useRequest<T>(
  load: (signal: AbortSignal) => Promise<T>,
  sources: WatchSource[] = [],
) {
  const data = shallowRef<T | null>(null)
  const error = ref<ApiError | null>(null)
  const loading = ref(false)
  let controller: AbortController | null = null

  async function run() {
    controller?.abort()
    controller = new AbortController()
    const { signal } = controller
    loading.value = true
    error.value = null
    try {
      const result = await load(signal)
      if (!signal.aborted) data.value = result
    } catch (e) {
      if (signal.aborted) return
      error.value = e instanceof ApiError ? e : new ApiError(0, 'Could not reach the server.')
    } finally {
      if (!signal.aborted) loading.value = false
    }
  }

  watch(sources, run, { immediate: true })
  onScopeDispose(() => controller?.abort())

  return { data, error, loading, reload: run }
}
