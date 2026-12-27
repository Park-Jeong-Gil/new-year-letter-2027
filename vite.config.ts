import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.endsWith('/three/build/three.module.js')) return 'three-webgl'
        },
      },
    },
  },
  plugins: [
    react(),
    {
      name: 'preview-origin',
      transformIndexHtml(html) {
        return html.replace('__PUBLIC_ORIGIN__', host ? 'https://' + host : '')
      },
    },
  ],
})
