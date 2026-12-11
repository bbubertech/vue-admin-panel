/** True when the panel runs against the in-browser mock API instead of a real backend. */
export const isDemo = !import.meta.env.VITE_API_URL && import.meta.env.VITE_MOCK_API !== 'false'

export const demoAccount = { email: 'owner@demo.test', password: 'password' }
