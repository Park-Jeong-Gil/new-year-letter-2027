import { useState } from 'react'
import { ArrowLeft, Download, ExternalLink, RotateCcw, Share2 } from 'lucide-react'
import { countAction } from './analytics'
import { chromeIntent, saveMode, saveUrl, type PrintSource } from './imageSave'
import { imageName } from './letterPrint'
import { lifetimeSeconds } from './download'
import { useImageDownload } from './useImageDownload'

export type PreparedImage = { url: string; png: Blob | string; share?: ShareData }

// Kakao iOS handles data: downloads. Keep the large base64 string out of
// other browsers and use the same URL for preview and download.
export async function previewUrl(image: Blob | string) {
  if (typeof image === 'string') return image
  if (saveMode(navigator.userAgent) !== 'ios') return URL.createObjectURL(image)
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(image)
  })
}

function BrowserHelp({ link, android, failed }: { link: string; android: boolean; failed?: boolean }) {
  const [status, setStatus] = useState<'copied' | 'manual'>()
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setStatus('copied')
    } catch {
      setStatus('manual')
    }
  }
  const browser = android ? 'Chrome' : 'Safari'
  return (
    <div className="browser-help">
      <p className="save-help" role="status">
        {status === 'copied' ? (
          <>저장 주소를 복사했어요. {browser} 주소창에 붙여 넣어 주세요.</>
        ) : status === 'manual' ? (
          <>아래 주소를 길게 눌러 복사한 뒤 {browser}에서 열어 주세요.</>
        ) : (
          <>
            {android ? (
              <>
                {failed ? '카톡에서 저장을 준비하지 못했어요.' : '다른 브라우저에서 저장할 수 있어요.'}
                <br />
                <a href={chromeIntent(link)}><ExternalLink /> Chrome에서 저장</a>
                {' · '}
              </>
            ) : '저장이 안 되면 '}
            <button type="button" onClick={copy}>저장 주소 복사</button>
          </>
        )}
        <br />주소를 아는 사람은 이미지를 볼 수 있어요.
      </p>
      {status === 'manual' && (
        <input aria-label="이미지 저장 주소" value={link} readOnly autoFocus onFocus={(e) => e.target.select()} />
      )}
    </div>
  )
}

type Props = {
  source: PrintSource
  image?: PreparedImage
  failed: boolean
  retry: () => void
  back?: () => void
  sharing?: boolean
  setSharing?: (value: boolean) => void
}

export function ImageActions({ source, image, failed, retry, back, sharing, setSharing }: Props) {
  const [help, setHelp] = useState(false)
  const fortune = source.kind === 'fortune'
  const mode = saveMode(navigator.userAgent)
  const { download, anchor, status, start } = useImageDownload()
  const android = mode === 'android'
  const fallback = (android && status === 'failed') || (mode !== 'download' && help)
  const link = image && fallback ? saveUrl(source, location.origin) : ''
  const filename = fortune ? '2027-새해운세-' + source.card.reading[0] + '.png' : imageName
  const saveClass = 'action ' + (image?.share ? 'secondary' : 'primary')
  async function share() {
    if (!image?.share || sharing) return
    setSharing?.(true)
    setHelp(false)
    try {
      await navigator.share(image.share)
    } catch (error) {
      if ((error as Error | null)?.name !== 'AbortError') setHelp(true)
    } finally {
      setSharing?.(false)
    }
  }

  return (
    <>
      <div className={back ? 'save-fortune' : 'share-actions'}>
        {back && (
          <button type="button" className="action secondary" onClick={back}>
            <ArrowLeft /> 공유 화면으로
          </button>
        )}
        {image ? (
          <>
            {android && !download ? (
              <button
                type="button"
                className={saveClass}
                disabled={status === 'pending' || sharing}
                aria-busy={status === 'pending'}
                onClick={() => {
                  setHelp(false)
                  void start(image.png, setSharing)
                }}
              >
                <Download />
                {status === 'pending' ? '저장 준비 중…' : status === 'failed' ? '저장 다시 시도' : '이미지 저장'}
              </button>
            ) : (
              <a
                ref={anchor}
                className={saveClass}
                href={download?.href ?? image.url}
                download={filename}
                referrerPolicy="no-referrer"
                onClick={(event) => {
                  if (download && Date.now() >= download.until) {
                    event.preventDefault()
                    void start(image.png, setSharing)
                    return
                  }
                  if (!download) setHelp(true)
                  if (fortune) countAction('save')
                }}
              >
                <Download /> 이미지 저장
              </a>
            )}
            {image.share && (
              <button className="action primary" type="button" onClick={share} disabled={sharing}>
                <Share2 /> 이미지 공유
              </button>
            )}
          </>
        ) : failed ? (
          <button type="button" className="action primary" onClick={retry}>
            <RotateCcw /> {fortune ? '저장 다시 시도' : '다시 시도'}
          </button>
        ) : (
          <button type="button" disabled className="action primary" aria-busy="true">
            이미지 준비 중…
          </button>
        )}
      </div>
      {link ? (
        <BrowserHelp key={link} link={link} android={android} failed={status === 'failed'} />
      ) : android && image ? (
        <p className="save-help upload-notice" role="status">
          {download ? (
            <>
              다운로드를 요청했어요.{' '}
              <button type="button" onClick={() => setHelp(true)}>저장이 안 되나요?</button>
            </>
          ) : status === 'pending' ? '이미지를 전송하고 있어요.' : (
            <>저장을 누르면 이미지를 서버에 {lifetimeSeconds}초간 보관해요.</>
          )}
        </p>
      ) : image && help && (
        <p role="status" className="save-help">
          {fortune ? '저장이 안 되면 ' : '저장이나 공유가 안 되면 '}
          <a href={image.url} target="_blank" rel="noopener">이미지를 열어</a> 길게 눌러 주세요.
        </p>
      )}
    </>
  )
}
