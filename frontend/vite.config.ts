import { fileURLToPath } from 'node:url'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const frontend = fileURLToPath(new URL('./', import.meta.url))

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    {
      name: 'portal-api-content-security-policy',
      apply: 'build',
      async writeBundle({ dir }) {
        const api = loadEnv(mode, frontend, 'VITE_').VITE_API_URL
        if (!dir || !api) return
        const url = new URL(api, 'https://elc.mlsctiet.com')
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
          throw new Error('VITE_API_URL must be an HTTP(S) address without credentials.')
        const path = resolve(dir, '_headers')
        const headers = await readFile(path, 'utf8')
        await writeFile(path, headers.replace('https://elc-backend.mlsctiet.com', url.origin))
      },
    },
  ],
  // The portal API runs as a local Worker (npm run dev:backend). Proxying keeps the session
  // cookie same-origin in development, as it is same-site in production.
  server: {
    proxy: { '/api': 'http://localhost:8787' },
    fs: {
      allow: [frontend, fileURLToPath(new URL('../node_modules/', import.meta.url))],
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem,key}',
        '**/.git/**',
        '**/.wrangler/**',
        '**/.npmrc',
        '**/.dev.vars',
        '**/.dev.vars.*',
      ],
    },
  },
  cacheDir: fileURLToPath(new URL('../node_modules/.vite/elc-frontend', import.meta.url)),
}))
