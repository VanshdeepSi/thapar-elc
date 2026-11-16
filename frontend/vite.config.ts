import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // The portal API runs as a local Worker (npm run dev:backend). Proxying keeps the session
  // cookie same-origin in development, as it is same-site in production.
  server: { proxy: { '/api': 'http://localhost:8787' } },
  cacheDir: fileURLToPath(new URL('../node_modules/.vite/elc-frontend', import.meta.url)),
})
