import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronRight, Trash2 } from 'lucide-react'
import { Dialog, ImageButton } from './Dialogs'
import type { Inbox } from './inbox'
import { messageOf, type Letter } from './letters'
import { ReadCard } from './ReadCard'
import { useStartMusic } from './BackgroundMusic'
import ram from './ram.svg'
import './inbox.css'

const day = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })

export function LetterRack({
  inbox,
  close,
  openImage,
  remove,
}: {
  inbox: Inbox
  close: () => void
  openImage: (letter: Letter) => void
  remove: (key: string) => void
}) {
  const { cards, warning } = inbox
  const startMusic = useStartMusic()
  const [selected, setSelected] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [notice, setNotice] = useState('')
  const current = cards.find((entry) => entry.key === selected)
  const back = useRef<HTMLButtonElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const previous = useRef<HTMLButtonElement | null>(null)
  const list = useRef<HTMLDivElement>(null)
  function backToRack() {
    setSelected('')
    setConfirming(false)
  }
  useEffect(() => {
    if (current) {
      if (confirming) cancel.current?.focus()
      else back.current?.focus()
    } else if (previous.current) {
      const button = previous.current
      if (button.isConnected) button.focus({ preventScroll: true })
      else list.current?.focus({ preventScroll: true })
      previous.current = null
      backToRack()
    }
  }, [current, confirming])
  return (
    <Dialog
      title="받은 편지"
      className="archive"
      close={close}
      cancel={() => (confirming ? setConfirming(false) : current ? backToRack() : close())}
    >
      <div hidden={!!current}>
        <div className="rack-total">{cards.length}통</div>
        <div className="gobi">
          <div className="rack-slots" ref={list} role="region" aria-label="편지꽂이" tabIndex={-1}>
            {cards.length ? (
              cards.map((card) => (
                <div className="slot" key={card.key}>
                  <button
                    type="button"
                    className="saved-envelope"
                    onClick={(event) => {
                      startMusic()
                      previous.current = event.currentTarget
                      setNotice('')
                      setSelected(card.key)
                    }}
                  >
                    <img src={ram} alt="" />
                    <span>
                      <strong>
                        <bdi>{card.letter.from}</bdi> 님
                      </strong>
                      <span className="excerpt" dir="auto">
                        {messageOf(card.letter)}
                      </span>
                      <time dateTime={new Date(card.received).toISOString()}>
                        {day.format(card.received)}
                      </time>
                    </span>
                    <ChevronRight />
                  </button>
                </div>
              ))
            ) : (
              <div className="slot unfilled">
                <strong>{warning ? '편지꽂이를 확인할 수 없어요' : '아직 받은 편지가 없어요'}</strong>
                {!warning && <span>연하장을 열어 보면 여기에 한 통씩 쌓여요.</span>}
              </div>
            )}
          </div>
        </div>
        <p className="storage-copy" role="status">
          {warning || notice || '이 브라우저에만 보관돼요. 사이트 데이터를 지우면 편지도 사라져요.'}
        </p>
      </div>
      {current && (
        <div className="keepsake">
          <button className="back-to-rack" ref={back} type="button" onClick={backToRack}>
            <ArrowLeft /> 목록으로
          </button>
          <ReadCard letter={current.letter} stored />
          {confirming ? (
            <div className="remove-confirm">
              <p>이 브라우저에서 편지를 지울까요?</p>
              <button ref={cancel} type="button" className="small" onClick={() => setConfirming(false)}>
                취소
              </button>
              <button
                className="small delete"
                type="button"
                onClick={() => {
                  remove(current.key)
                  setNotice('편지를 지웠어요.')
                  backToRack()
                }}
              >
                지우기
              </button>
            </div>
          ) : (
            <div className="keepsake-actions">
              <ImageButton open={() => openImage(current.letter)} />
              <button className="discard" type="button" onClick={() => setConfirming(true)}>
                <Trash2 /> 편지 지우기
              </button>
            </div>
          )}
        </div>
      )}
    </Dialog>
  )
}
