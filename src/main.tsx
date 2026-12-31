import { StrictMode, useEffect, useMemo, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import { publicPageView } from './analytics'
import { decodeLetter } from './letters'
import { Composer } from './Composer'
import { BackgroundMusic } from './BackgroundMusic'
import { lockPageScroll } from './viewport'
import './style.css'
import './dialogs.css'
import './stationery.css'
import './community.css'

function subscribe(onChange: () => void) {
  window.addEventListener('popstate', onChange)
  window.addEventListener('hashchange', onChange)
  return () => {
    window.removeEventListener('popstate', onChange)
    window.removeEventListener('hashchange', onChange)
  }
}
function App() {
  useEffect(lockPageScroll, [])
  const href = useSyncExternalStore(subscribe, () => location.href)
  const incoming = useMemo(() => {
    const url = new URL(href)
    if (!url.searchParams.has('open') && !url.hash.startsWith('#v')) return undefined
    return decodeLetter(url.hash)
  }, [href])
  if (incoming === null)
    return (
      <main className="invalid">
        <section className="error-sheet">
          <h2>연하장을 열 수 없어요</h2>
          <p>링크가 끝까지 복사됐는지 확인하거나 보낸 분께 다시 받아 주세요.</p>
          <a href="/" className="action primary">
            새 편지 쓰기
          </a>
        </section>
      </main>
    )
  return (
    <BackgroundMusic>
      <Composer incoming={incoming} />
    </BackgroundMusic>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {import.meta.env.PROD && import.meta.env.VITE_VERCEL_ENV === 'production' && (
      <Analytics beforeSend={publicPageView} />
    )}
  </StrictMode>,
)
