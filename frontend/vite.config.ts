import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  cacheDir: fileURLToPath(new URL('../node_modules/.vite/elc-frontend', import.meta.url)),
})
