import { decodeLetter, letterUrl, type Letter } from './letters'

export type Keepsake = { key: string; received: number; letter: Letter }
export type Inbox = { cards: Keepsake[]; warning?: string }

// One entry per link. Opening two cards in different tabs cannot overwrite a list.
// The fragment already contains everything needed to restore v1 and v2 letters.
export const shelf = 'newyear:2027:received:'
export function cardKey(letter: Letter) {
  return shelf + new URL(letterUrl(letter, 'https://example.org')).hash
}

export function collection(store: Pick<Storage, 'key' | 'length' | 'getItem'>) {
  const cards: Keepsake[] = []
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i)
    if (!key?.startsWith(shelf)) continue
    const received = Number(store.getItem(key))
    if (!Number.isSafeInteger(received) || received <= 0 || received > 8.64e15) continue
    const letter = decodeLetter(key.slice(shelf.length))
    if (letter && cardKey(letter) === key) cards.push({ key, received, letter })
  }
  return cards.sort((a, b) => b.received - a.received)
}

export function keep(store: Pick<Storage, 'getItem' | 'setItem'>, letter: Letter, now: number) {
  const key = cardKey(letter)
  const stamp = Number(store.getItem(key))
  if (!(stamp > 0 && Number.isSafeInteger(stamp) && stamp <= 8.64e15)) store.setItem(key, String(now))
}

export function loadInbox(): Inbox {
  try {
    return { cards: collection(window.localStorage) }
  } catch {
    return {
      cards: [],
      warning: '이 브라우저에서 저장소를 사용할 수 없어요. 받은 링크를 따로 간직해 주세요.',
    }
  }
}

export function receive(letter: Letter): Inbox {
  try {
    keep(window.localStorage, letter, Date.now())
    return loadInbox()
  } catch {
    return { ...loadInbox(), warning: '편지를 보관하지 못했어요. 받은 링크를 따로 간직해 주세요.' }
  }
}

export function removeCard(key: string): Inbox {
  if (!key.startsWith(shelf)) return loadInbox()
  try {
    window.localStorage.removeItem(key)
    return loadInbox()
  } catch {
    return { ...loadInbox(), warning: '편지를 지우지 못했어요. 저장소 설정을 확인해 주세요.' }
  }
}
