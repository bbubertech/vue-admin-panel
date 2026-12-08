import { onScopeDispose } from 'vue'

/**
 * Call `check` every `interval` ms until it returns true. Stops on unmount.
 * Polling stays simple and works through any proxy; for this panel's job sizes
 * a request a second is plenty.
 */
export function usePolling(interval = 1000) {
  let timer: ReturnType<typeof setTimeout> | undefined
  let stopped = false

  function stop() {
    stopped = true
    clearTimeout(timer)
  }

  async function start(check: () => Promise<boolean>) {
    stop()
    stopped = false
    const tick = async () => {
      if (stopped) return
      let done = true
      try {
        done = await check()
      } finally {
        if (!done && !stopped) timer = setTimeout(tick, interval)
      }
    }
    await tick()
  }

  onScopeDispose(stop)
  return { start, stop }
}
