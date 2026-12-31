import { useEffect, useState } from 'react'
import { ArrowLeft, Download, RotateCcw } from 'lucide-react'
import type { Draw } from './fortunes'
import { fortuneImages } from './fortuneImage'
import { countAction } from './analytics'

export function SaveFortune({ sender, card, back }: { sender: string; card: Draw; back: () => void }) {
  const [url, setUrl] = useState('')
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [saving, setSaving] = useState(false)
  const [category, title, forecast, tip] = card.reading

  // Prepare the link as the sheet opens so the tap is a native download.
  useEffect(() => {
    let active = true
    const objectUrls: string[] = []
    async function prepare() {
      for await (const image of fortuneImages(sender, card)) {
        if (!active) return
        const src = typeof image === 'string' ? image : URL.createObjectURL(image)
        if (typeof image !== 'string') objectUrls.push(src)
        setUrl(src)
      }
    }
    prepare().catch(() => {
      if (active) setFailed(true)
    })
    return () => {
      active = false
      for (const src of objectUrls) URL.revokeObjectURL(src)
    }
  }, [sender, card, retry])

  return (
    <>
      <div className="fortune-print">
        <div className={url ? 'sr' : 'fortune-copy'} aria-live="polite">
          <div className="year">2027</div>
          <img className="pouch" src={card.bag.image} alt={card.bag.name + ' 복주머니'} />
          <div style={{ color: card.bag.silk }}>
            <bdi>{sender}</bdi>님의 {category}
          </div>
          <div className="ink-heading" aria-hidden="true">
            {title}
          </div>
          <p>{forecast}</p>
          <strong>까치의 귀띔</strong>
          <p>{tip}</p>
        </div>
        {url && <img className="fortune-png" src={url} alt="" width="1080" height="1440" />}
      </div>
      <div className="save-fortune">
        <button type="button" className="action secondary" onClick={back}>
          <ArrowLeft />
          공유 화면으로
        </button>
        {failed && !url ? (
          <button
            className="action primary"
            onClick={() => {
              setFailed(false)
              setRetry((n) => n + 1)
            }}
            type="button"
          >
            <RotateCcw />
            저장 다시 시도
          </button>
        ) : url ? (
          <a
            className="action primary"
            download={'2027-새해운세-' + category + '.png'}
            href={url}
            onClick={() => {
              setSaving(true)
              countAction('save')
            }}
          >
            <Download />
            이미지 저장
          </a>
        ) : (
          <button type="button" disabled className="action primary" aria-busy="true">
            이미지 준비 중…
          </button>
        )}
      </div>
      {failed && !url && (
        <p role="alert" className="save-help">
          이미지를 준비하지 못했어요. 다시 시도해 주세요.
        </p>
      )}
      {url && saving && (
        <p role="status" className="save-help">
          저장이 안 되면{' '}
          <a href={url} target="_blank" rel="noopener">
            이미지를 열어
          </a>{' '}
          길게 눌러 주세요.
        </p>
      )}
    </>
  )
}
