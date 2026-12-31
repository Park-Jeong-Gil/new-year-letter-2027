// The web view token is present on both Android and iOS, even when iOS
// also exposes navigator.share. Other browsers must not load Kakao's SDK.
export function isKakaoTalk(userAgent: string) {
  return /\bKAKAOTALK\b/i.test(userAgent)
}

// A default feed repeats the full link for every component, exceeding
// Kakao's message size limit on long letters. The custom feed uses a
// single common /?open=1#${LETTER} link for the image, text and button.
export function kakaoCard(link: string, templateId: number) {
  const fragment = new URL(link).hash.slice(1)
  if (!/^v[12]\.[A-Za-z0-9_-]+$/.test(fragment)) throw new Error('Missing letter')
  return { templateId, templateArgs: { LETTER: fragment } }
}

type KakaoSdk = {
  init(key: string): void
  isInitialized(): boolean
  Share: { sendCustom(card: ReturnType<typeof kakaoCard>): void }
}

export type KakaoShare = KakaoSdk['Share']

let pending: Promise<KakaoShare> | undefined

function getSdk() {
  return (window as Window & { Kakao?: KakaoSdk }).Kakao
}

function initialize(key: string) {
  const sdk = getSdk()
  if (!sdk) throw new Error('Kakao SDK unavailable')
  if (!sdk.isInitialized()) sdk.init(key)
  if (!sdk.isInitialized() || typeof sdk.Share?.sendCustom !== 'function')
    throw new Error('Kakao Share unavailable')
  return sdk.Share
}

// Share a single download across dialog reopens and React Strict Mode.
// Failed loads can be retried without touching the current letter.
export async function loadKakaoShare(key: string): Promise<KakaoShare> {
  if (!key) throw new Error('Missing Kakao JavaScript key')
  if (pending) return pending
  if (getSdk()) return initialize(key)

  pending = new Promise<KakaoShare>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js'
    script.integrity = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj'
    script.crossOrigin = 'anonymous'
    script.referrerPolicy = 'no-referrer'
    const timer = window.setTimeout(fail, 8000)
    function fail() {
      window.clearTimeout(timer)
      script.onload = script.onerror = null
      script.remove()
      reject(new Error('Kakao SDK failed to load'))
    }
    script.onerror = fail
    script.onload = () => {
      window.clearTimeout(timer)
      try {
        resolve(initialize(key))
      } catch {
        fail()
      }
    }
    document.head.appendChild(script)
  })
  try {
    return await pending
  } finally {
    pending = undefined
  }
}
