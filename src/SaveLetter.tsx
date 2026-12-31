import { useEffect, useRef, useState } from 'react'
import { Download, RotateCcw, Share2 } from 'lucide-react'
import { Dialog } from './Dialogs'
import { imageName, imageShare, printableLetter } from './letterPrint'
import { greetings, type Letter } from './letters'
import './letterImage.css'

type ImageResult = { url: string; share?: ShareData; reflowed: boolean }

export function SaveLetter({ letter, close }: { letter: Letter; close: () => void }) {
  const sheet = useRef<HTMLDivElement>(null)
  const [hideNames, setHideNames] = useState(true)
  const [image, setImage] = useState<ImageResult>()
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [sharing, setSharing] = useState(false)
  const [help, setHelp] = useState(false)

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
      url = URL.createObjectURL(blob)
      setImage({ url, share: imageShare(blob, navigator), reflowed })
    }
    void prepare()
      .catch(() => {
        if (active) setFailed(true)
      })
      .finally(() => window.clearTimeout(timer))
    return () => {
      active = false
      window.clearTimeout(timer)
      if (url) URL.revokeObjectURL(url)
    }
  }, [letter, hideNames, retry])

  async function share() {
    if (!image?.share || sharing) return
    setSharing(true)
    setHelp(false)
    try {
      // The same file as the preview. No title, URL or private message metadata.
      await navigator.share(image.share)
    } catch (error) {
      if ((error as Error | null)?.name !== 'AbortError') setHelp(true)
    } finally {
      setSharing(false)
    }
  }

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
      <label className="audience">
        <input
          type="checkbox"
          checked={hideNames}
          disabled={sharing}
          onChange={(event) => {
            // Immediately remove the old image and both actions on a privacy change.
            setImage(undefined)
            setHelp(false)
            setFailed(false)
            setHideNames(event.target.checked)
          }}
        />
        보내는 이와 받는 이 가리기
      </label>
      <p className="fine" role="status">
        {hideNames ? '본문에 적은 이름은 그대로 보여요.' : '이름과 본문이 모두 보여요.'}
        {image?.reflowed && ' 한 장에 맞춰 줄바꿈을 줄였어요.'}
      </p>
      <div className="share-actions">
        {failed ? (
          <button
            type="button"
            className="action primary"
            onClick={() => {
              setFailed(false)
              setRetry((n) => n + 1)
            }}
          >
            <RotateCcw /> 다시 시도
          </button>
        ) : image ? (
          <>
            <a
              className={'action ' + (image.share ? 'secondary' : 'primary')}
              href={image.url}
              download={imageName}
              onClick={() => setHelp(true)}
            >
              <Download /> 이미지 저장
            </a>
            {image.share && (
              <button className="action primary" type="button" onClick={share} disabled={sharing}>
                <Share2 /> 이미지 공유
              </button>
            )}
          </>
        ) : (
          <button type="button" disabled className="action primary" aria-busy="true">
            이미지 준비 중…
          </button>
        )}
      </div>
      {image && help && (
        <p role="status" className="save-help">
          저장이나 공유가 안 되면{' '}
          <a href={image.url} target="_blank" rel="noopener">이미지를 열어</a> 길게 눌러 주세요.
        </p>
      )}
    </Dialog>
  )
}
