import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import { isDemo } from './lib/demo'
import './styles/main.css'

async function start() {
  // Without VITE_API_URL the panel talks to an in-browser mock of the API.
  if (isDemo) {
    const { worker } = await import('./mocks/browser')
    await worker.start({
      onUnhandledRequest: 'bypass',
      quiet: true,
      serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    })
  }

  createApp(App).use(router).mount('#app')
}

void start()
