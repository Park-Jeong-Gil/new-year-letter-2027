import { bags, readings, type Draw } from './fortunes'
import { isKakaoTalk } from './kakaoShare'
import {
  bodyError, decodeFields, encodeFields, greetings, messageOf, nameError,
  type Greeting, type Letter,
} from './letters'

export type PrintSource =
  | { kind: 'letter'; letter: Letter; hideNames: boolean }
  | { kind: 'fortune'; sender: string; card: Draw }

// A blob: URL only works in the document that created it. Carry the minimum
// print inputs in the fragment so opening Chrome needs no upload or inbox entry.
export function saveUrl(source: PrintSource, origin: string) {
  const url = new URL('/?save=' + source.kind, origin)
  if (source.kind === 'letter') {
    const { letter, hideNames } = source
    url.hash = 's1.' + encodeFields([
      hideNames ? '' : letter.from, hideNames ? '' : letter.to, letter.id, messageOf(letter),
    ])
  } else {
    const { sender, card } = source
    url.hash = 's1.' + encodeFields([sender, card.bag.name, card.reading[1]])
  }
  return url.href
}

export function decodeSave(url: URL): PrintSource | null {
  if (!url.hash.startsWith('#s1.')) return null
  const fields = decodeFields(url.hash.slice(4))
  if (!fields) return null
  const kind = url.searchParams.get('save')
  if (kind === 'letter' && fields.length === 4) {
    const [from, to, id, body] = fields
    if (!Object.hasOwn(greetings, id) || bodyError(body)) return null
    if (!from && to) return null
    if (nameError(from, from !== '') || nameError(to, false)) return null
    return { kind, letter: { from, to, id: id as Greeting, body }, hideNames: !from }
  }
  if (kind === 'fortune' && fields.length === 3) {
    const [sender, name, title] = fields
    const bag = bags.find((item) => item.name === name)
    if (!bag || nameError(sender, true)) return null
    const reading = readings[bag.name].find((item) => item[1] === title)
    if (reading) return { kind, sender, card: { bag, reading } }
  }
  return null
}

export function saveMode(userAgent: string) {
  if (!isKakaoTalk(userAgent)) return 'download'
  return /Android/i.test(userAgent) ? 'android' : 'ios'
}

// Called only with an app-generated URL, never with a redirect parameter.
export function chromeIntent(link: string) {
  const url = new URL(link)
  return 'intent://' + url.host + url.pathname + url.search + url.hash +
    '#Intent;scheme=' + url.protocol.slice(0, -1) + ';package=com.android.chrome;end'
}
