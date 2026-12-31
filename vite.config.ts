import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
const origin = host ? 'https://' + host : ''
const preview = (received: boolean) => {
  const title = received ? '새해 연하장이 도착했어요' : '2027 근하신년 · 새해 연하장'
  const description = received
    ? '까치가 물고 온 봉투를 열어 보세요.'
    : '소중한 분께 새해 인사를 쓰고 복주머니에서 올해의 운세도 뽑아 보세요.'
  const image = received ? 'arrival' : 'post'
  return [
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${origin}/art/${image}.jpg" />`,
    `<meta property="og:image:alt" content="눈 덮인 산 앞에서 연하장을 물고 있는 까치" />`,
  ].join('\n    ')
}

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
      name: 'letter-previews',
      transformIndexHtml(html, ctx) {
        const url = new URL(ctx.originalUrl || '/', 'http://localhost')
        return html.replace('<!-- social-preview -->', preview(url.searchParams.get('open') === '1'))
      },
      // Both documents boot the same app. The letter stays in the browser fragment.
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          const index = bundle['index.html']
          if (index?.type !== 'asset' || !String(index.source).includes(preview(false))) {
            throw new Error('Missing homepage preview in built HTML')
          }
          this.emitFile({
            type: 'asset',
            fileName: 'letter.html',
            source: String(index.source).replace(preview(false), preview(true)),
          })
        },
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, _res, next) => {
          const url = new URL(req.url || '/', 'http://localhost')
          if (url.pathname === '/' && url.searchParams.get('open') === '1') req.url = '/letter.html'
          next()
        })
      },
    },
  ],
})
