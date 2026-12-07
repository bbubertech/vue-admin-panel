import { ref } from 'vue'

const message = ref<string | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined

export function useToast() {
  function show(text: string, ms = 3500) {
    message.value = text
    clearTimeout(timer)
    timer = setTimeout(() => (message.value = null), ms)
  }
  return { message, show }
}
