import { useEffect, useState } from 'react'
import { ImageActions, previewUrl, type PreparedImage } from './ImageActions'
import type { Draw } from './fortunes'
import { fortuneImages } from './fortuneImage'

export function SaveFortune({ sender, card, back }: { sender: string; card: Draw; back?: () => void }) {
  const [print, setPrint] = useState<PreparedImage>()
  const url = print?.url
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [category, title, forecast, tip] = card.reading

  // Prepare the link as the sheet opens so the tap is a native download.
  useEffect(() => {
    let active = true
    const objectUrls: string[] = []
    async function prepare() {
      for await (const image of fortuneImages(sender, card)) {
        if (!active) return
        const src = await previewUrl(image)
        if (!active) {
          if (src.startsWith('blob:')) URL.revokeObjectURL(src)
          return
        }
        if (src.startsWith('blob:')) objectUrls.push(src)
        setPrint({ url: src, png: image })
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
      <ImageActions
        source={{ kind: 'fortune', sender, card }}
        back={back}
        key={url?.startsWith('blob:') ? url : 'fortune'}
        image={print}
        failed={failed}
        retry={() => {
          setFailed(false)
          setRetry((n) => n + 1)
        }}
      />
      {failed && !url && (
        <p role="alert" className="save-help">
          이미지를 준비하지 못했어요. 다시 시도해 주세요.
        </p>
      )}
    </>
  )
}
