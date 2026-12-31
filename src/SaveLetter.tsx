import { useEffect, useRef, useState } from 'react'
import { ImageActions, previewUrl, type PreparedImage } from './ImageActions'
import { Dialog } from './Dialogs'
import { imageShare, printableLetter } from './letterPrint'
import { greetings, type Letter } from './letters'
import './letterImage.css'

type ImageResult = PreparedImage & { reflowed: boolean }

type Props = { letter: Letter; close: () => void; fixedHideNames?: boolean }

export function SaveLetter({ letter, close, fixedHideNames }: Props) {
  const sheet = useRef<HTMLDivElement>(null)
  const [hideNames, setHideNames] = useState(fixedHideNames ?? true)
  const [image, setImage] = useState<ImageResult>()
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [sharing, setSharing] = useState(false)

  useEffect(() => {
    let active = true
    let url: string | undefined
    const timer = window.setTimeout(() => {
      active = false
      setFailed(true)
    }, 12000)
    async function prepare() {
      const { letterImage } = await import('./letterImage')
      if (!active || !sheet.current) return
      const copy = printableLetter(letter, hideNames)
      const { blob, reflowed } = await letterImage(copy, sheet.current)
      if (!active) return
      url = await previewUrl(blob)
      if (!active) {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url)
        return
      }
      setImage({ url, png: blob, share: imageShare(blob, navigator), reflowed })
    }
    void prepare()
      .catch(() => {
        if (active) setFailed(true)
      })
      .finally(() => window.clearTimeout(timer))
    return () => {
      active = false
      window.clearTimeout(timer)
      if (url?.startsWith('blob:')) URL.revokeObjectURL(url)
    }
  }, [letter, hideNames, retry])

  return (
    <Dialog title="연하장 이미지" close={close} className="image-sheet">
      <div className="letter-print" data-tone={greetings[letter.id][0]} ref={sheet}>
        {image ? (
          <img
            className="letter-png"
            src={image.url}
            width="1080"
            height="1350"
            alt={hideNames ? '보내는 이와 받는 이를 가린 연하장' : '이름을 포함한 연하장'}
          />
        ) : failed ? (
          <span role="alert">이미지를 만들지 못했어요.</span>
        ) : (
          <span role="status">연하장을 이미지로 만들고 있어요.</span>
        )}
      </div>
      {fixedHideNames === undefined && (
        <label className="audience">
          <input
            type="checkbox"
            checked={hideNames}
            disabled={sharing}
            onChange={(event) => {
              // Immediately remove the old image and both actions on a privacy change.
              setImage(undefined)
              setFailed(false)
              setHideNames(event.target.checked)
            }}
          />
          보내는 이와 받는 이 가리기
        </label>
      )}
      <p className="fine" role="status">
        {hideNames ? '본문에 적은 이름은 그대로 보여요.' : '이름과 본문이 모두 보여요.'}
        {image?.reflowed && ' 한 장에 맞춰 줄바꿈을 줄였어요.'}
      </p>
      <ImageActions
        key={String(hideNames)}
        source={{ kind: 'letter', letter, hideNames }}
        image={image}
        failed={failed}
        retry={() => {
          setFailed(false)
          setRetry((n) => n + 1)
        }}
        sharing={sharing}
        setSharing={setSharing}
      />
    </Dialog>
  )
}
