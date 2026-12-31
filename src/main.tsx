import { StrictMode, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import { publicPageView } from './analytics'
import { decodeLetter } from './letters'
import { Composer } from './Composer'
import { BackgroundMusic } from './BackgroundMusic'
import { lockPageScroll } from './viewport'
import { initialFonts } from './fonts'
import { decodeSave } from './imageSave'
import { Dialog } from './Dialogs'
import { SaveLetter } from './SaveLetter'
import { SaveFortune } from './SaveFortune'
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

// A browser handoff must not play the delivery, store a received letter,
// count a new draw, or require interaction with the editor.
function SavePage({ url }: { url: URL }) {
  const source = useMemo(() => decodeSave(url), [url])
  const [ready, setReady] = useState(false)
  useEffect(() => {
    void initialFonts.then(() => setReady(true), () => setReady(true))
  }, [])
  const close = () => location.replace('/')
  if (!source) return (
    <main className="invalid">
      <section className="error-sheet">
        <h2>저장 주소를 열 수 없어요</h2>
        <p>카카오톡으로 돌아가 저장 주소를 끝까지 복사해 주세요.</p>
      </section>
    </main>
  )
  if (!ready) return <main className="invalid" role="status">이미지를 준비하고 있어요.</main>
  if (source.kind === 'letter') {
    return <SaveLetter letter={source.letter} close={close} fixedHideNames={source.hideNames} />
  }
  return (
    <Dialog title={source.card.reading[1]} close={close} className="fortune result">
      <div className="blessing" tabIndex={-1}>
        <SaveFortune sender={source.sender} card={source.card} />
      </div>
    </Dialog>
  )
}

function App() {
  useEffect(lockPageScroll, [])
  const href = useSyncExternalStore(subscribe, () => location.href)
  const url = useMemo(() => new URL(href), [href])
  const incoming = useMemo(() => {
    if (!url.searchParams.has('open') && !url.hash.startsWith('#v')) return undefined
    return decodeLetter(url.hash)
  }, [url])
  if (url.searchParams.has('save')) return <SavePage key={href} url={url} />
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
