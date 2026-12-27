import { useEffect, useState } from 'react'
import { Download, RotateCcw } from 'lucide-react'
import type { Draw } from './fortunes'

export function SaveFortune({ sender, card }: { sender: string; card: Draw }) {
  const [url, setUrl] = useState('')
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [saving, setSaving] = useState(false)

  // Prepare the link while the sheet opens. The download itself remains
  // a native, direct tap even if the fonts and artwork took time to load.
  useEffect(() => {
    let active = true
    let objectUrl = ''
    async function prepare() {
      const { fortuneImage } = await import('./fortuneImage')
      if (!active) return
      const image = await fortuneImage(sender, card)
      if (!active) return
      objectUrl = URL.createObjectURL(image)
      setUrl(objectUrl)
    }
    prepare().catch(() => {
      if (active) setFailed(true)
    })
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [sender, card, retry])

  if (failed)
    return (
      <div className="save-fortune">
        <p role="alert">이미지를 만들지 못했어요.</p>
        <button
          className="action secondary"
          onClick={() => {
            setFailed(false)
            setRetry((n) => n + 1)
          }}
          type="button"
        >
          <RotateCcw />
          다시 시도
        </button>
      </div>
    )
  return (
    <div className="save-fortune">
      {url ? (
        <a
          className="action primary"
          download={'2027-새해운세-' + card.reading[0] + '.png'}
          href={url}
          onClick={() => setSaving(true)}
        >
          <Download />
          이미지 저장
        </a>
      ) : (
        <button type="button" disabled className="action primary" aria-busy="true">
          이미지 준비 중…
        </button>
      )}
      {url && saving && (
        <p role="status">
          저장이 안 되면{' '}
          <a href={url} target="_blank" rel="noopener">
            이미지를 열어
          </a>{' '}
          길게 눌러 주세요.
        </p>
      )}
    </div>
  )
}
