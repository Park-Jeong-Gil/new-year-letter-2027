import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  X, Link, Share2, MessageCircle, Check, Copy, ArrowLeft, ChevronRight, ClipboardCheck, ImageDown,
} from 'lucide-react'
import { bags, draw, type Draw } from './fortunes'
import { SaveFortune } from './SaveFortune'
import { loadFortunePaper } from './fortuneImage'
import { countAction } from './analytics'
import { isKakaoTalk, kakaoCard, loadKakaoShare, type KakaoShare } from './kakaoShare'
import './fortune.css'

const kakaoKey = import.meta.env.VITE_KAKAO_JAVASCRIPT_KEY?.trim() ?? ''
const templateId = Number(import.meta.env.VITE_KAKAO_TEMPLATE_ID)
const kakaoConfigured = !!kakaoKey && Number.isSafeInteger(templateId) && templateId > 0

export function Dialog({
  title,
  children,
  close,
  cancel = close,
  className,
  skip,
}: {
  title: string
  children: ReactNode
  cancel?: () => void
  className?: string
  skip?: () => void
  close: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  useLayoutEffect(() => {
    const el = ref.current!
    el.scrollTop = 0
    const target =
      el.querySelector<HTMLElement>('.skip, .blessing') ?? el.querySelector('h2')
    target?.focus({ preventScroll: true })
  }, [className, title])
  return (
    <dialog
      aria-labelledby={titleId}
      ref={ref}
      className={className}
      onCancel={(event) => {
        event.preventDefault()
        cancel()
      }}
      onClick={(e) => {
        if (e.target === ref.current && !skip) close()
      }}
    >
      {skip && (
        <>
          <span className="sr" role="status">
            {title}
          </span>
          <button type="button" className="small skip" onClick={skip}>
            건너뛰기
          </button>
        </>
      )}
      <div className="modal-body" inert={!!skip}>
        <h2 id={titleId} tabIndex={-1}>
          {title}
        </h2>
        <button type="button" className="close" onClick={close} aria-label="닫기">
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}

export function ImageButton({ open }: { open: () => void }) {
  return (
    <button type="button" className="small image-button" aria-haspopup="dialog" onClick={open}>
      <ImageDown aria-hidden="true" />
      이미지 저장
    </button>
  )
}

export function Share({
  sender,
  link,
  recipient,
  flying,
  onDesk,
  openImage,
  start,
  skip,
  close,
}: {
  sender: string
  link: string
  recipient: string
  flying: boolean
  onDesk: boolean
  openImage: () => void
  start: () => void
  skip: () => void
  close: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState('')
  const [copyFlash, setCopyFlash] = useState(0)
  useEffect(() => {
    if (!copyFlash) return
    const timer = window.setTimeout(() => setCopyFlash(0), 3000)
    return () => clearTimeout(timer)
  }, [copyFlash])
  const [eligible, setEligible] = useState(false)
  const [showFortune, setShowFortune] = useState(false)
  const [card, setCard] = useState<Draw>()
  const inTalk = isKakaoTalk(navigator.userAgent)
  const [talk, setTalk] = useState<KakaoShare | 'loading' | 'failed'>('loading')
  const [sharing, setSharing] = useState(false)
  const lastTalkRequest = useRef(-Infinity)
  const preparing = inTalk && kakaoConfigured && talk === 'loading'
  useEffect(() => {
    if (!preparing) return
    let active = true
    loadKakaoShare(kakaoKey).then(
      (sdk) => { if (active) setTalk(sdk) },
      () => { if (active) setTalk('failed') },
    )
    return () => { active = false }
  }, [preparing])
  function shareHint() {
    if (status) return status
    if (inTalk) {
      if (!kakaoConfigured) return '카카오톡 공유를 사용할 수 없어요. 링크를 복사해 보내세요.'
      if (preparing) return '카카오톡 공유를 준비하고 있어요.'
      if (talk === 'failed') return '카카오톡에 연결하지 못했어요. 다시 시도하거나 링크를 복사해 주세요.'
    }
    return '링크를 복사하면 대화창에 붙여 넣을 수 있어요.'
  }
  function copied() {
    countAction('copied')
    setStatus('')
    setCopyFlash((count) => count + 1)
    setEligible(true)
  }
  function back() {
    if (showFortune) setShowFortune(false)
    else close()
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      copied()
    } catch {
      setCopyFlash(0)
      input.current?.focus()
      input.current?.select()
      setStatus('링크를 길게 눌러 복사하거나 복사 단축키를 써 주세요.')
    }
  }
  async function share() {
    if (sharing) return
    setCopyFlash(0)
    if (inTalk) {
      if (talk === 'loading') return
      if (talk === 'failed') {
        setStatus('')
        setTalk('loading')
        return
      }
      const now = performance.now()
      if (now - lastTalkRequest.current < 1200) return
      lastTalkRequest.current = now
      countAction('share')
      try {
        // Invoke directly on the tap. The SDK has no delivery/cancel callback.
        talk.sendCustom(kakaoCard(link, templateId))
        setEligible(true)
        setStatus('공유창이 열리지 않으면 링크를 복사해 보내세요.')
      } catch {
        setStatus('카카오톡 공유를 열지 못했어요. 링크를 복사해 보내세요.')
      }
      return
    }
    if (typeof navigator.share !== 'function') {
      input.current?.focus()
      input.current?.select()
      setStatus('이 브라우저에서는 공유창을 열 수 없어요. 링크를 복사해 보내세요.')
      return
    }
    setSharing(true)
    setStatus('')
    countAction('share')
    try {
      // Avoid turning the title into a second line of text in messaging apps.
      await navigator.share({ url: link })
      setStatus('')
      setEligible(true)
    } catch (error) {
      if ((error as Error | null)?.name !== 'AbortError') setStatus('링크를 복사해 메신저에 붙여 넣어 주세요.')
    } finally {
      setSharing(false)
    }
  }
  if (!flying && showFortune) {
    return (
      <Dialog
        title={card ? card.reading[1] : '새해 복주머니'}
        close={close}
        cancel={back}
        className={card ? 'fortune result' : onDesk ? 'fortune on-desk' : 'fortune picker'}
      >
        <div
          className="blessing"
          key={card ? 'result' : 'pick'}
          tabIndex={-1}
          data-pouch={onDesk && card ? bags.indexOf(card.bag) : undefined}
        >
          {card ? (
            <SaveFortune sender={sender} card={card} back={back} />
          ) : (
            <>
              <div className="choose-title">
                <div className="year">2027</div>
                <div className="ink-heading" aria-hidden="true">
                  새해 복주머니
                </div>
                <p className="choose-line">
                  <bdi>{sender}</bdi>님, 마음 가는 주머니를 골라 보세요.
                </p>
              </div>
              <div
                className="pouches"
                id={onDesk ? 'pouch-choices' : undefined}
                onPointerMove={(e) => {
                  // The invitation can sit under the same pointer as the middle bag.
                  if (e.pointerType === 'mouse' && (e.movementX || e.movementY))
                    e.currentTarget.dataset.hover = ''
                }}
              >
                {bags.map((bag) => (
                  <button
                    key={bag.name}
                    type="button"
                    aria-label={bag.name + ' 복주머니'}
                    onClick={() => {
                      setCard(draw(bag))
                      countAction('drawn')
                    }}
                  >
                    {!onDesk && <img className="pouch" src={bag.image} alt="" />}
                    <span>{bag.name}</span>
                  </button>
                ))}
              </div>
              <p className="private-note">운세는 나만 볼 수 있어요.</p>
              <div className="fortune-nav">
                <button onClick={back} type="button">
                  <ArrowLeft />
                  공유 화면으로
                </button>
              </div>
            </>
          )}
        </div>
      </Dialog>
    )
  }
  return (
    <Dialog
      title={flying ? '까치가 복주머니를 가져오고 있어요' : '연하장이 완성됐어요'}
      close={close}
      cancel={flying ? skip : close}
      skip={flying ? skip : undefined}
      className={flying ? 'share-sheet departing' : 'share-sheet'}
    >
      <p>
        {recipient ? (
          <>
            <bdi>{recipient}</bdi> 님께 이 링크를 보내세요.
          </>
        ) : (
          '같은 링크를 여러 사람에게 보내도 돼요.'
        )}
      </p>
      <div className="link-row">
        <Link size={18} />
        <input
          aria-label="연하장 링크"
          ref={input}
          readOnly
          value={link}
          onFocus={(e) => e.target.select()}
          onCopy={(e) => {
            const el = e.currentTarget
            if (el.selectionStart === 0 && el.selectionEnd === link.length) copied()
          }}
        />
      </div>
      <div className="share-actions">
        <button
          type="button"
          className="action primary"
          onClick={copy}
          aria-label="링크 복사"
          title="클립보드에 연하장 링크 복사"
        >
          {copyFlash ? <Check /> : <Copy />}
          {copyFlash ? '복사 완료' : '링크 복사'}
        </button>
        <button
          type="button"
          className="action dark"
          onClick={share}
          disabled={sharing || preparing || (inTalk && !kakaoConfigured)}
          aria-busy={sharing || preparing}
        >
          {inTalk ? (
            <>
              <MessageCircle aria-hidden="true" />
              {talk === 'failed' ? '다시 시도' : '카카오톡 공유'}
            </>
          ) : (
            <>
              <Share2 aria-hidden="true" />
              공유하기
            </>
          )}
        </button>
      </div>
      <p role="status" aria-atomic="true" className="notice">
        {copyFlash ? (
          <span key={copyFlash} className="copy-feedback">
            <ClipboardCheck aria-hidden="true" />링크를 클립보드에 복사했어요.
          </span>
        ) : shareHint()}
      </p>
      {eligible && (
        <button
          type="button"
          className="fortune-invite"
          onClick={() => {
            void loadFortunePaper()
            if (!card) start()
            setShowFortune(true)
          }}
        >
          <img className="pouch" src={(card?.bag ?? bags[1]).image} alt="" />
          <span>{card ? '내 새해 운세 다시 보기' : '내 새해 운세 뽑기'}</span>
          <ChevronRight />
        </button>
      )}
      <ImageButton open={openImage} />
      {['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && (
        <p className="fine">이 기기에서만 열리는 테스트 링크예요.</p>
      )}
      <p className="fine">
        링크가 있으면 누구나 이름과 편지를 볼 수 있어요. 보낸 링크는 회수할 수 없어요.
      </p>
    </Dialog>
  )
}
