import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import './styles/main.css'

async function start() {
  // Without VITE_API_URL the panel talks to an in-browser mock of the API.
  if (!import.meta.env.VITE_API_URL && import.meta.env.VITE_MOCK_API !== 'false') {
    const { worker } = await import('./mocks/browser')
    await worker.start({ onUnhandledRequest: 'bypass', quiet: true })
  }

  createApp(App).use(router).mount('#app')
}

void start()
