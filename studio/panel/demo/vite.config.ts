import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import proyecto from '../../proyecto.json' with { type: 'json' }

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  oxc: { jsx: { runtime: 'automatic' } },
  server: { port: 3344, strictPort: true, fs: { allow: [fileURLToPath(new URL('../../..', import.meta.url))] }, proxy: { '/sanity': { target: `https://${proyecto.projectId}.api.sanity.io`, changeOrigin: true, rewrite: (r) => r.slice(7) } } },
})
