import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X, Link, Share2, Check, Copy, ArrowLeft, ChevronRight } from 'lucide-react'
import { bags, draw, type Draw } from './fortunes'
import { SaveFortune } from './SaveFortune'
import ram from './ram.svg'
import './fortune.css'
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
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  useEffect(() => {
    const el = ref.current!
    el.scrollTop = 0
    const target =
      el.querySelector<HTMLElement>('.skip, .blessing') ?? el.querySelector<HTMLElement>('.close')
    target?.focus({ preventScroll: true })
  }, [className, title])
  return (
    <dialog
      aria-labelledby="dialog-title"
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
        <button type="button" className="close" onClick={close} aria-label="닫기">
          <X />
        </button>
        <h2 id="dialog-title">{title}</h2>
        {children}
      </div>
    </dialog>
  )
}

export function Share({
  sender,
  link,
  recipient,
  flying,
  onDesk,
  start,
  skip,
  close,
}: {
  sender: string
  link: string
  recipient: string
  flying: boolean
  onDesk: boolean
  start: () => void
  skip: () => void
  close: () => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState('')
  const [eligible, setEligible] = useState(false)
  const [showFortune, setShowFortune] = useState(false)
  const [card, setCard] = useState<Draw>()
  function copied() {
    setStatus('링크를 복사했어요.')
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
      input.current?.focus()
      input.current?.select()
      setStatus('링크를 길게 눌러 복사하거나 복사 단축키를 써 주세요.')
    }
  }
  async function share() {
    try {
      await navigator.share({ title: '2027 근하신년 · 연하장이 도착했어요', url: link })
      setStatus('')
      setEligible(true)
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setStatus('링크를 복사해 메신저에 붙여 넣어 주세요.')
    }
  }
  if (!flying && showFortune) {
    return (
      <Dialog
        title={card ? card.reading[1] : '내게 돌아온 새해 복'}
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
            <div aria-live="polite">
              <div className="year">2027</div>
              <div className="gifted">
                <bdi>{sender}</bdi> 님의 {card.reading[0]}
              </div>
              <img className="pouch" src={card.bag.image} alt={card.bag.name + ' 복주머니'} />
              <div className="ink-heading" aria-hidden="true">
                {card.reading[1]}
              </div>
              <p className="forecast">{card.reading[2]}</p>
              <div className="one-thing">
                <span>까치의 귀띔</span>
                <p>{card.reading[3]}</p>
                <img src={ram} alt="붉은 양 낙관" />
              </div>
            </div>
          ) : (
            <>
              <div className="choose-title">
                <div className="year">2027</div>
                <div className="ink-heading" aria-hidden="true">
                  내게 돌아온 새해 복
                </div>
                <p className="choose-line">
                  <bdi>{sender}</bdi> 님, 복주머니 하나를 골라 보세요.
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
                    onClick={() => setCard(draw(bag))}
                  >
                    {!onDesk && <img className="pouch" src={bag.image} alt="" />}
                    <span>{bag.name}</span>
                  </button>
                ))}
              </div>
              <p className="private-note">재미로 보는 운세예요. 연하장에는 담기지 않아요.</p>
            </>
          )}
          {card && <SaveFortune sender={sender} card={card} />}
          <div className="fortune-nav">
            <button onClick={back} type="button">
              <ArrowLeft />
              공유 화면으로
            </button>
          </div>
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
        <button type="button" className="action primary" onClick={copy}>
          {status === '링크를 복사했어요.' ? <Check /> : <Copy />}링크 복사
        </button>
        {typeof navigator.share === 'function' && (
          <button type="button" className="action dark" onClick={share}>
            <Share2 />
            공유하기
          </button>
        )}
      </div>
      <p role="status" className="notice">
        {status}
      </p>
      {eligible && (
        <button
          type="button"
          className="fortune-invite"
          onClick={() => {
            if (!card) start()
            setShowFortune(true)
          }}
        >
          <img className="pouch" src={(card?.bag ?? bags[1]).image} alt="" />
          <span>{card ? '내 새해 운세 다시 보기' : '내 새해 운세 뽑기'}</span>
          <ChevronRight />
        </button>
      )}
      {['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && (
        <p className="fine">이 기기에서만 열리는 테스트 링크예요.</p>
      )}
      <p className="fine">
        링크가 있으면 누구나 이름과 편지를 볼 수 있어요. 보낸 링크는 회수할 수 없어요.
      </p>
    </Dialog>
  )
}
