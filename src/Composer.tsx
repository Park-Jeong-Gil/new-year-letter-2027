import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
} from 'react'
import {
  ArrowLeft,
  Check,
  CircleHelp,
  Eye,
  Feather,
  MailOpen,
  Mails,
  RotateCcw,
  Send,
  Shuffle,
  Undo2,
} from 'lucide-react'
import {
  bodyError,
  bodyLimit,
  countCharacters,
  greetingForTone,
  greetings,
  suggestions,
  letterUrl,
  linkError,
  longName,
  nameError,
  recipientError,
  shuffle,
  type Greeting,
  type Letter,
} from './letters'
import { LetterRack } from './LetterRack'
import { ReadCard } from './ReadCard'
import { TonePicker } from './TonePicker'
import { cardKey, loadInbox, receive, removeCard, shelf } from './inbox'
import { countAction } from './analytics'
import { CommunityCounts } from './CommunityCounts'
import { Dialog, ImageButton, Share } from './Dialogs'
import { SaveLetter } from './SaveLetter'
import { MusicButton, useStartMusic } from './BackgroundMusic'
import { prepareFonts } from './fonts'
import { fitEditor } from './viewport'
import { fitNameInputs } from './nameFit'
import { loadPaperArt } from './scene/artwork'
import type { SceneProps } from './scene/Scene'
import ram from './ram.svg'

const initialFonts = prepareFonts()
const Scene = lazy(async () => {
  const [{ default: World }, art] = await Promise.all([import('./scene/Scene'), loadPaperArt()])
  return { default: (props: Omit<SceneProps, 'art'>) => <World {...props} art={art} /> }
})
class SceneBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export type Phase =
  | 'intro'
  | 'write'
  | 'sealing'
  | 'perched'
  | 'flying'
  | 'landed'
  | 'opening'
  | 'read'
  | 'returning'
  | 'replay'
  | 'dispatch'
  | 'carrying'
  | 'choosing'
const next: Partial<Record<Phase, Phase>> = {
  intro: 'write',
  sealing: 'perched',
  flying: 'landed',
  opening: 'read',
  returning: 'write',
  replay: 'perched',
  dispatch: 'carrying',
  carrying: 'choosing',
}
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const status: Partial<Record<Phase, string>> = {
  intro: '연하장을 펼치고 있어요.',
  sealing: '편지를 접어 까치에게 건네고 있어요.',
  flying: '까치가 편지를 물고 날아오고 있어요.',
  opening: '편지를 펼치고 있어요.',
  returning: '편지지로 돌아가고 있어요.',
  replay: '까치가 다시 가지에 앉아요.',
}

export function Composer({ incoming }: { incoming?: Letter }) {
  const startMusic = useStartMusic()
  const [phase, setPhase] = useState<Phase>(() => {
    if (incoming) return motion.matches ? 'read' : 'perched'
    return motion.matches ? 'write' : 'intro'
  })
  const [ready, setReady] = useState(false)
  const [fontsReady, setFontsReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [skipIntro, setSkipIntro] = useState(false)
  const [reduced, setReduced] = useState(motion.matches)
  const [dialog, setDialog] = useState<'share' | 'help' | 'inbox' | null>(null)
  const [exportLetter, setExportLetter] = useState<Letter>()
  const [inbox, setInbox] = useState(loadInbox)
  const opened = useRef<Letter | undefined>(undefined)
  const completed = useRef<string | undefined>(undefined)
  const receivedKey = useMemo(() => incoming && cardKey(incoming), [incoming])
  const [from, setFrom] = useState('')
  // A common card carries no addressee, including after switching back from a named card.
  const [to, setTo] = useState<string | null>(null)
  const [body, setBody] = useState('')
  const [id, setId] = useState<Greeting>('w1')
  const tone = greetings[id][0]
  const [undo, setUndo] = useState<{ body: string; id: Greeting } | null>(null)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const main = useRef<HTMLElement>(null)
  const readView = useRef<HTMLDivElement>(null)
  const names = useRef<HTMLDivElement>(null)
  const sender = useRef<HTMLInputElement>(null)
  const recipient = useRef<HTMLInputElement>(null)
  const area = useRef<HTMLTextAreaElement>(null)
  const previous = useRef(incoming)
  const first = useRef(true)
  const letter = useMemo<Letter>(
    () => incoming ?? { from: from.normalize().trim(), to: to?.normalize().trim() ?? '', id, body },
    [incoming, from, to, id, body],
  )
  const count = countCharacters(body)
  const still = failed || reduced
  const loading = !fontsReady || (!ready && !failed)
  const isWriting = !loading && phase === 'write'
  const reading = !loading && phase === 'read'
  const folding =
    ready &&
    !still &&
    (phase === 'sealing' || phase === 'opening' || phase === 'replay' || phase === 'dispatch')
  const stage = phase === 'perched' || phase === 'landed'
  const journey = phase === 'dispatch' || phase === 'carrying'
  const fortune = journey || phase === 'choosing'
  const live = ready && !failed
  useEffect(() => {
    const finish = () => setFontsReady(true)
    void initialFonts.then(finish, finish)
  }, [])
  useLayoutEffect(() => {
    if (isWriting && main.current) return fitEditor(main.current)
  }, [isWriting])
  useLayoutEffect(() => {
    if (fontsReady && names.current && (longName(from) || longName(to ?? ''))) {
      return fitNameInputs(names.current)
    }
  }, [fontsReady, from, to, tone, error])
  const fallback = useCallback(() => setFailed(true), [])
  const loaded = useCallback(() => setReady(true), [])
  useEffect(() => {
    const lost = (event: Event) => {
      if (event.target instanceof HTMLCanvasElement && main.current?.contains(event.target)) fallback()
    }
    document.addEventListener('webglcontextcreationerror', lost, true)
    return () => document.removeEventListener('webglcontextcreationerror', lost, true)
  }, [fallback])
  const complete = useCallback((finished: Phase) => {
    setPhase((current) => (current === finished ? (next[finished] ?? current) : current))
  }, [])

  useEffect(() => {
    const update = () => setReduced(motion.matches)
    motion.addEventListener('change', update)
    return () => motion.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    function update(event: StorageEvent) {
      if (!event.key || event.key.startsWith(shelf)) setInbox(loadInbox())
    }
    window.addEventListener('storage', update)
    return () => window.removeEventListener('storage', update)
  }, [])
  // A preview shares the reading view but has no incoming letter. Skip the
  // previous card's last frame when navigating between two incoming links.
  useEffect(() => {
    if (previous.current !== incoming) {
      previous.current = incoming
      opened.current = undefined
      setExportLetter(undefined)
      setDialog(null)
      setSending(false)
      setPhase(incoming ? (still ? 'read' : 'perched') : still ? 'write' : 'returning')
      if (!still) return
    }
    if (incoming && reading && opened.current !== incoming) {
      opened.current = incoming
      if (!inbox.cards.some((card) => card.key === receivedKey)) countAction('opened')
      setInbox(receive(incoming))
    }
  }, [incoming, reading, still, inbox.cards, receivedKey])
  useEffect(() => {
    if (dialog !== 'share' || incoming) return
    // Both preview and direct send reach this dialog. Reopening it is not a new letter.
    const key = cardKey(letter)
    if (completed.current !== key) {
      completed.current = key
      countAction('created')
    }
  }, [dialog, incoming, letter])
  useEffect(() => {
    if (loading) return
    if (phase === 'intro') {
      if (still) complete('intro')
      return
    }
    if (fortune) {
      if (still && journey) setPhase('choosing')
      return
    }
    if (phase === 'perched' && sending) {
      setDialog('share')
      setSending(false)
    }
    if (still && !isWriting && !reading) {
      if (sending) {
        setDialog('share')
        setSending(false)
      }
      setPhase(sending || phase === 'returning' ? 'write' : 'read')
    }
  }, [phase, sending, still, isWriting, reading, fortune, journey, loading, complete])
  useEffect(() => {
    if (failed || (ready && !next[phase])) return
    // Never replace a working form halfway through typing. A stuck scene
    // falls back once, and time spent in another app doesn't count.
    let timer: number | undefined
    const watch = () => {
      clearTimeout(timer)
      if (!document.hidden) timer = window.setTimeout(fallback, 12000)
    }
    watch()
    document.addEventListener('visibilitychange', watch)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', watch)
    }
  }, [ready, failed, phase, fallback])
  useLayoutEffect(() => {
    const view = readView.current
    if (!view) return
    if (phase === 'opening' || phase === 'read') {
      view.scrollTop = 0
      view.querySelector('.message')?.scrollTo(0, 0)
    } else if (phase === 'replay' || phase === 'dispatch' || phase === 'sealing') {
      // A long letter folds at the same line the reader was looking at.
      const offset = view.querySelector('.message')?.scrollTop ?? 0
      view.querySelectorAll('#fold-ink .message').forEach((line) => (line.scrollTop = offset))
    }
  }, [phase])
  useEffect(() => {
    if (!first.current) main.current?.focus({ preventScroll: true })
    first.current = false
  }, [phase])
  const goBack = useCallback(() => {
    setSending(false)
    setPhase(still ? 'write' : 'returning')
  }, [still])
  useEffect(() => {
    if (dialog || isWriting || exportLetter) return
    function escape(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      if (phase === 'intro') setSkipIntro(true)
      else if (!incoming) goBack()
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [phase, isWriting, incoming, goBack, dialog, exportLetter])

  function submit(send: boolean) {
    const validations = [
      [nameError(from, true), sender.current],
      [recipientError(to), recipient.current],
      [bodyError(body) || linkError(letter), area.current],
    ] as const
    for (const [msg, field] of validations)
      if (msg) {
        setError(msg)
        field?.focus()
        return
      }
    setError('')
    if (!send) {
      // The author can proofread without ever entering the delivery sequence.
      setPhase('read')
      return
    }
    if (still || !live) {
      setDialog('share')
      return
    }
    setSending(true)
    setPhase('sealing')
  }
  function onSubmit(e: FormEvent) {
    e.preventDefault()
    submit(true)
  }
  function recommend() {
    startMusic()
    if (body && body !== suggestions[id]) setUndo({ body, id })
    const pick = shuffle(tone, body === suggestions[id] ? id : undefined)
    setId(pick)
    setBody(suggestions[pick])
    setError('')
  }
  function restore() {
    if (!undo) return
    setId(greetingForTone(undo.id, tone))
    setBody(undo.body)
    setUndo(null)
    setError('')
  }
  function writeOwn() {
    history.pushState(null, '', '/')
    window.dispatchEvent(new Event('popstate'))
  }
  const inboxButton = (
    <button
      type="button"
      className="small inbox-button"
      onClick={() => setDialog('inbox')}
      aria-haspopup="dialog"
    >
      <Mails />
      받은 편지
      {inbox.cards.length > 0 && (
        <span>
          {inbox.cards.length}
          <span className="sr">통</span>
        </span>
      )}
    </button>
  )
  return (
    <main ref={main} tabIndex={-1} className={live ? 'studio live' : 'studio'} data-phase={phase}>
      {!failed && (
        <div className="world" aria-hidden="true">
          <SceneBoundary onFail={fallback}>
            <Suspense fallback={null}>
              <Scene
                phase={phase}
                letter={letter}
                fontsReady={fontsReady}
                onFail={fallback}
                onReady={loaded}
                onComplete={complete}
                reduced={reduced || (phase === 'intro' && skipIntro)}
              />
            </Suspense>
          </SceneBoundary>
        </div>
      )}
      <div className="sr" role="status">
        {loading
          ? '연하장을 준비하고 있어요.'
          : reading && !incoming ? '연하장 미리보기' : status[phase]}
      </div>
      {(loading || phase === 'intro') && (
        <button
          type="button"
          className="welcome"
          disabled={phase !== 'intro' || skipIntro}
          aria-label={
            phase === 'intro' && !skipIntro ? '등장 장면 건너뛰고 편지 쓰기' : '연하장 준비 중'
          }
          onClick={() => setSkipIntro(true)}
        >
          <span>
            <img src={ram} alt="" />
            {loading ? '연하장을 준비하고 있어요' : '연하장을 펼치고 있어요'}
          </span>
        </button>
      )}
      <div className={'view editor' + (isWriting ? '' : ' off')} inert={!isWriting}>
        <div className="page">
          <header>
            <div className="year">
              <span>2027</span>
            </div>
            <h1>
              근하신년
              <img className="seal" src={ram} alt="" />
            </h1>
            <p>정미년, 따뜻한 새해 인사를 전합니다.</p>
          </header>
          <form className="sheet" data-tone={tone} id="writing-paper" onSubmit={onSubmit} noValidate>
            <div className="impression" aria-hidden="true" />
            <div className="names" ref={names}>
              <label className="name-field">
                <span>보내는 이</span>
                <input
                  required
                  ref={sender}
                  value={from}
                  autoComplete="off"
                  maxLength={160}
                  onClick={startMusic}
                  onChange={(e) => {
                    startMusic()
                    setFrom(e.target.value)
                    setError('')
                  }}
                />
              </label>
              <div className={to === null ? undefined : 'name-field'}>
                <label className="audience">
                  <input
                    type="checkbox"
                    aria-label="받는 사람 적기"
                    checked={to !== null}
                    onChange={(event) => {
                      setTo(event.currentTarget.checked ? '' : null)
                      setError('')
                    }}
                  />
                  {to === null ? '받는 사람 적기' : '받는 이'}
                </label>
                {to !== null && (
                  <input
                    ref={recipient}
                    aria-label="받는 이"
                    required
                    value={to}
                    autoComplete="off"
                    maxLength={160}
                    onClick={startMusic}
                    onChange={(e) => {
                      startMusic()
                      setTo(e.target.value)
                      setError('')
                    }}
                  />
                )}
              </div>
            </div>
            <textarea
              id="body"
              required
              ref={area}
              rows={5}
              value={body}
              aria-label="편지 내용"
              aria-invalid={count > bodyLimit}
              aria-describedby="count form-error"
              placeholder="새해 인사를 적어 주세요."
              onClick={startMusic}
              onChange={(e) => {
                startMusic()
                setBody(e.target.value)
                setError('')
              }}
            />
            <div className="assist">
              <TonePicker value={tone} onChange={(next) => setId(greetingForTone(id, next))} />
              <button type="button" onClick={recommend}>
                <Shuffle />
                인사말 추천
              </button>
              {undo && (
                <button
                  type="button"
                  className="undo"
                  aria-label="직접 쓴 내용 되돌리기"
                  onClick={restore}
                >
                  <Undo2 />
                  <span>되돌리기</span>
                </button>
              )}
              <span className={count > bodyLimit ? 'excess' : 'counter'} id="count">
                {count} / {bodyLimit}
              </span>
            </div>
            <div id="form-error" role="alert">
              {error}
            </div>
            <div className="actions">
              <button
                id="preview-letter"
                type="button"
                className="action secondary"
                onClick={() => submit(false)}
              >
                <Eye />
                미리보기
              </button>
              <button id="send-letter" type="submit" className="action primary">
                <Send />
                연하장 보내기
              </button>
            </div>
          </form>
          <CommunityCounts active={isWriting && !dialog} />
        </div>
      </div>
      {!loading && phase !== 'intro' && phase !== 'returning' && (
        <div className="toolbar">
          <MusicButton />
          {reading && !incoming && (
            <span className="preview-label"><Eye aria-hidden="true" /> 미리보기</span>
          )}
          {reading && <ImageButton open={() => setExportLetter(letter)} />}
          {(isWriting || (reading && incoming)) && inboxButton}
          {isWriting && (
            <button
              type="button"
              aria-label="이용 방법"
              className="small help"
              onClick={() => setDialog('help')}
            >
              <CircleHelp />
            </button>
          )}
          {!reading && !dialog && (sending || incoming) && (
            <button
              type="button"
              className="small skip"
              onClick={() => {
                if (incoming) {
                  startMusic()
                  setPhase('read')
                } else {
                  setSending(false)
                  setPhase('write')
                  setDialog('share')
                }
              }}
            >
              {sending ? '바로 공유하기' : '바로 읽기'}
            </button>
          )}
        </div>
      )}
      {!loading && incoming && stage && !dialog && (
        <div className="delivery">
          {phase === 'perched' && (
            <div className="announcement" data-long-name={longName(letter.from) || undefined}>
              <div className="year">2027</div>
              <h1>
                <bdi>{letter.from}</bdi> 님이
                <br />
                연하장을 보냈어요
              </h1>
            </div>
          )}
          <button
            type="button"
            className="call"
            disabled={!live}
            onClick={() => {
              if (phase === 'landed') startMusic()
              setPhase(phase === 'perched' ? 'flying' : 'opening')
            }}
          >
            <span className="action primary">
              {phase === 'perched' ? (
                <>
                  <Feather />
                  {live ? '까치 부르기' : '까치가 오고 있어요'}
                </>
              ) : (
                <>
                  <MailOpen />
                  봉투 열기
                </>
              )}
            </span>
          </button>
        </div>
      )}
      <div ref={readView} className={'view read' + (reading ? '' : ' off')} inert={!reading}>
        <div className="page">
          <div id="reading-paper">
            <ReadCard letter={letter} ready={fontsReady} />
            {folding && (
              <div id="fold-ink" aria-hidden="true">
                <ReadCard letter={letter} />
                <ReadCard letter={letter} />
              </div>
            )}
          </div>
          <div className="actions after">
            {incoming ? (
              !still && (
                <button className="action secondary" onClick={() => setPhase('replay')}>
                  <RotateCcw />
                  다시 보기
                </button>
              )
            ) : (
              <button className="action secondary" onClick={goBack}>
                <ArrowLeft />
                수정하기
              </button>
            )}
            <button className="action primary" onClick={incoming ? writeOwn : () => submit(true)}>
              {incoming ? (
                <>
                  <Feather />
                  나도 연하장 쓰기
                </>
              ) : (
                <>
                  <Send />
                  연하장 보내기
                </>
              )}
            </button>
          </div>
          {incoming && (
            <div role="status" className="saved-state">
              {inbox.warning ||
                (inbox.cards.some((c) => c.key === receivedKey)
                  ? '‘받은 편지’에서 다시 읽을 수 있어요.'
                  : '편지꽂이에서 지운 편지예요.')}
            </div>
          )}
        </div>
      </div>
      {dialog === 'inbox' && (
        <LetterRack
          inbox={inbox}
          openImage={setExportLetter}
          remove={(key) => setInbox(removeCard(key))}
          close={() => setDialog(null)}
        />
      )}
      {dialog === 'share' && !incoming && (
        <Share
          link={letterUrl(letter, location.origin)}
          openImage={() => setExportLetter(letter)}
          sender={letter.from}
          recipient={letter.to}
          flying={journey}
          onDesk={phase === 'choosing' && !still && live}
          start={() => {
            if (!live || still) return
            if (phase === 'perched') setPhase('carrying')
            else if (reading || isWriting) setPhase('dispatch')
          }}
          skip={() => setPhase('choosing')}
          close={() => {
            setDialog(null)
            if (phase === 'perched' || fortune) goBack()
          }}
        />
      )}
      {exportLetter && <SaveLetter letter={exportLetter} close={() => setExportLetter(undefined)} />}
      {dialog === 'help' && (
        <Dialog title="연하장 보내는 법" close={() => setDialog(null)}>
          <ol>
            <li>
              내 이름과 새해 인사를 적으면 여러 사람에게 같은 연하장을 보낼 수 있어요. 한 분의 이름을
              넣으려면 ‘받는 사람 적기’에 체크하세요.
            </li>
            <li>
              쓸 말이 떠오르지 않으면 ‘인사말 추천’을 눌러 보세요. 마음에 드는 문장을 골라 고쳐 써도
              돼요.
            </li>
            <li>
              ‘미리보기’에서 완성된 편지를 확인하세요. ‘수정하기’로 돌아와도 쓴 글은 남아요.
            </li>
            <li>
              ‘연하장 보내기’를 눌러 링크를 공유하세요. 링크가 있으면 누구나 편지를 읽을 수 있어요.
            </li>
            <li>
              링크를 복사하거나 공유하면 ‘내 새해 운세 뽑기’가 보여요. 복주머니를 고르고 운세를 이미지로
              저장해 보세요.
            </li>
            <li>
              미리보기와 받은 편지에서 ‘이미지 저장’을 누르면 이름을 가리고 연하장을 간직할 수 있어요.
            </li>
            <li>
              다른 분이 보낸 연하장은 ‘받은 편지’에서 다시 읽을 수 있어요. 이 브라우저에만 남고 사이트
              데이터를 지우면 함께 사라져요.
            </li>
          </ol>
          <button type="button" className="action primary" onClick={() => setDialog(null)}>
            <Check />
            확인
          </button>
        </Dialog>
      )}
    </main>
  )
}
