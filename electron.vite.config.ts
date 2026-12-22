import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'

// Some Electron-based terminals pass Node-only mode to child processes.
delete process.env.ELECTRON_RUN_AS_NODE

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    resolve: {
      alias: { '@': resolve('src/renderer/src') }
    },
    build: { minify: true },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'poco-content-security-policy',
        apply: 'build',
        transformIndexHtml: () => [{
          tag: 'meta',
          injectTo: 'head-prepend',
          attrs: {
            'http-equiv': 'Content-Security-Policy',
            content: "default-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'"
          }
        }]
      }
    ]
  }
})
