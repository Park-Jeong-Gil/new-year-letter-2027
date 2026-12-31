export const tones = {
  warm: '따뜻하게',
  casual: '친근하게',
  formal: '정중하게',
}

// IDs and text are part of published links. New editions get new IDs.
export const greetings = {
  w1: ['warm', '새해에는 반가운 소식이 자주 찾아오고,\n함께 웃을 일이 가득하길 바라요.'],
  w2: ['warm', '새해 첫 햇살처럼 따스한 행복이\n당신의 하루하루에 깃들길 바라요.'],
  w3: ['warm', '늘 곁에 있어 줘서 고마워요.\n올해도 함께 좋은 추억 많이 만들어요.'],
  w4: ['warm', '마음에 오래 품어 온 소망들이\n올해는 하나씩 꽃피기를 바라요.'],
  w5: ['warm', '바쁜 날에도 좋아하는 차 한 잔의 여유가,\n지친 날에는 다정한 위로가 함께하길 바라요.'],
  w6: ['warm', '설레는 아침과 편안한 밤이 이어지는\n따뜻한 한 해 보내세요. 새해 복 많이 받으세요!'],
  c1: ['casual', '올해는 우리 ‘언제 밥 한번 먹자’는 말 대신\n날짜부터 잡자. 새해 복 많이 받아!'],
  c2: ['casual', '올해도 맛있는 거 먹고 실컷 웃자.\n새해 첫 약속은 나랑 어때?'],
  c3: ['casual', '새해에도 네 편이 되어 줄게.\n하고 싶은 일, 마음껏 도전해 봐!'],
  c4: ['casual', '작년 사진을 보니 너랑 웃는 날이 참 많더라.\n우리 올해도 자주 만나자!'],
  c5: ['casual', '올해는 네가 기다리던 그 소식이\n꼭 찾아오면 좋겠다. 새해 복 많이 받아!'],
  c6: ['casual', '올해도 별일 없어도 전화하자.\n네 소소한 하루 얘기가 제일 재밌어.'],
  f1: [
    'formal',
    '지난 한 해 베풀어 주신 마음에 감사드립니다.\n새해에도 늘 건강과 평안이 함께하시길 바랍니다.',
  ],
  f2: ['formal', '새해 복 많이 받으십시오.\n가정에 건강과 행복이 가득하시길 기원합니다.'],
  f3: ['formal', '새해를 맞아 감사의 인사를 드립니다.\n뜻하신 일마다 좋은 결실을 맺으시길 바랍니다.'],
  f4: ['formal', '지난 한 해 보내 주신 믿음에 감사드립니다.\n올해도 소중한 인연을 이어 가길 바랍니다.'],
  f5: ['formal', '새해에는 기쁜 소식이 가득하고\n하시는 일마다 순조로우시기를 기원합니다.'],
  f6: ['formal', '따뜻한 가르침을 늘 마음에 새기고 있습니다.\n올 한 해도 건강하고 평안하시길 바랍니다.'],
  // 2027 추가분. 기존 ID와 문구는 위에 그대로 둔다.
  w7: ['warm', '새해에는 좋은 소식만 들려오길 바라요.\n늘 건강하고 평안하세요.'],
  w8: ['warm', '지난 한 해도 덕분에 따뜻했어요.\n새해에도 잘 부탁드려요.'],
  w9: ['warm', '새해에는 하시는 일마다 술술 풀리고\n기쁜 일이 넘치길 바라요.'],
  w10: ['warm', '한 해 동안 애써 주셔서 고마웠어요.\n새해에는 조금 더 쉬어 가며 지내세요.'],
  c7: ['casual', '올해는 걱정은 덜고 웃을 일은 더 많아지자.\n힘들 땐 언제든 연락해!'],
  c8: ['casual', '올해는 네가 바라던 일 꼭 이뤄지길 바랄게.\n잘되면 한턱 쏘는 거다!'],
  c9: ['casual', '벌써 또 한 해가 갔네.\n올해도 변함없이 잘 지내 보자!'],
  c10: ['casual', '새해에는 꽃길만 걷자.\n밥도 잘 챙겨 먹고, 잠도 푹 자고!'],
  f7: ['formal', '지난 한 해 보살펴 주셔서 감사합니다.\n새해에는 더욱 건강하시고 평안하시기를 빕니다.'],
  f8: ['formal', '새해를 맞아 감사의 마음을 전합니다.\n가정에 기쁨과 웃음이 늘 함께하시길 바랍니다.'],
  f9: ['formal', '늘 따뜻한 조언과 격려를 주셔서 감사합니다.\n새해에는 더 좋은 모습으로 보답하겠습니다.'],
  f10: ['formal', '새해에도 하시는 일마다 순조롭게 이루어지길 바랍니다.\n올 한 해도 잘 부탁드립니다.'],
} as const
export type Tone = keyof typeof tones
export type Greeting = keyof typeof greetings
export type Letter = Readonly<{ from: string; to: string; id: Greeting; body?: string }>

// v2 carries the full draft. Reuse the tone keys so older readers can open
// new cards, and leave the v1 lookup table above unchanged.
export const suggestions: Record<Greeting, string> = {
  w1: '지난 한 해 정말 고생 많으셨어요.\n새해에는 웃을 일만 가득하길 바라요.',
  w2: '지난 한 해 곁에 있어 주셔서 든든했어요.\n새해에도 좋은 추억 많이 만들어요.',
  w3: '붉은 양의 해가 밝았어요.\n양처럼 포근하고 넉넉한 한 해 보내세요.',
  w4: '새해에는 무엇보다 건강하시고,\n바라시는 일 모두 이루어지길 바라요.',
  w5: '추운 날씨에 감기 조심하시고요.\n새해에는 얼굴 자주 보고 지내요.',
  w6: '지난해 보내 주신 마음, 늘 감사했어요.\n새해에도 행복한 일만 가득하세요.',
  w7: '새해에는 좋은 소식만 들려오길 바라요.\n늘 건강하고 평안하세요.',
  w8: '지난 한 해도 덕분에 따뜻했어요.\n새해에도 잘 부탁드려요.',
  w9: '새해에는 하시는 일마다 술술 풀리고\n기쁜 일이 넘치길 바라요.',
  w10: '한 해 동안 애써 주셔서 고마웠어요.\n새해에는 조금 더 쉬어 가며 지내세요.',
  c1: '작년 한 해 정말 고생 많았어.\n올해는 좋은 일만 가득하자!',
  c2: '올해도 아프지 말고 건강하자.\n네가 하는 일 다 잘 풀리길 바랄게.',
  c3: '붉은 양의 해래. 양 기운 듬뿍 받아서\n올해는 통장도 마음도 두둑해지자!',
  c4: '올해는 우리 얼굴 좀 자주 보자.\n조만간 맛있는 거 먹으러 가자!',
  c5: '올해도 네가 있어서 든든하다.\n늘 응원하고 있는 거 알지?',
  c6: '작년에도 네 덕분에 많이 웃었어.\n늘 고맙다, 올해도 잘 부탁해!',
  c7: '올해는 걱정은 덜고 웃을 일은 더 많아지자.\n힘들 땐 언제든 연락해!',
  c8: '올해는 네가 바라던 일 꼭 이뤄지길 바랄게.\n잘되면 한턱 쏘는 거다!',
  c9: '벌써 또 한 해가 갔네.\n올해도 변함없이 잘 지내 보자!',
  c10: '새해에는 꽃길만 걷자.\n밥도 잘 챙겨 먹고, 잠도 푹 자고!',
  f1: '지난 한 해 베풀어 주신 은혜에 깊이 감사드립니다.\n새해에도 늘 건강하시기를 기원합니다.',
  f2: '희망찬 새해가 밝았습니다.\n올 한 해 건강하시고 뜻하시는 일 모두 이루시길 바랍니다.',
  f3: '찾아뵙고 인사드려야 하는데 글로 대신합니다.\n추운 날씨에 건강 잘 챙기시길 바랍니다.',
  f4: '정미년 새해를 맞아 삼가 인사드립니다.\n댁내 두루 평안하시고 행복이 가득하시길 기원합니다.',
  f5: '지난 한 해 이끌어 주신 덕분에 많이 배웠습니다.\n새해에도 변함없는 가르침 부탁드립니다.',
  f6: '지난 한 해 보내 주신 성원에 감사드립니다.\n새해에도 좋은 인연 이어 가기를 바랍니다.',
  f7: '지난 한 해 보살펴 주셔서 감사합니다.\n새해에는 더욱 건강하시고 평안하시기를 빕니다.',
  f8: '새해를 맞아 감사의 마음을 전합니다.\n가정에 기쁨과 웃음이 늘 함께하시길 바랍니다.',
  f9: '늘 따뜻한 조언과 격려를 주셔서 감사합니다.\n새해에는 더 좋은 모습으로 보답하겠습니다.',
  f10: '새해에도 하시는 일마다 순조롭게 이루어지길 바랍니다.\n올 한 해도 잘 부탁드립니다.',
}

// Preserve the selected stationery in the existing link format, including
// when a sender writes every word and never requests a suggestion.
const defaultGreeting: Record<Tone, Greeting> = { warm: 'w1', casual: 'c1', formal: 'f1' }

export function greetingForTone(id: Greeting, tone: Tone) {
  return greetings[id][0] === tone ? id : defaultGreeting[tone]
}

export function shuffle(tone: Tone, previous?: Greeting): Greeting {
  const options = (Object.keys(greetings) as Greeting[]).filter(
    (id) => greetings[id][0] === tone && id !== previous,
  )
  return options[Math.floor(Math.random() * options.length)]
}

const segmenter =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('ko', { granularity: 'grapheme' })
    : undefined
export function characters(text: string) {
  return segmenter ? Array.from(segmenter.segment(text), (part) => part.segment) : [...text]
}

export const nameLimit = 15
export function longName(name: string) {
  return countCharacters(name.normalize().trim()) >= 10
}

// Keep a natural space near the middle of the envelope label when possible.
// The original name stays intact on the card and in its link.
export function envelopeLines(name: string) {
  if (!longName(name)) return [name]
  const chars = characters(name)
  const middle = Math.ceil(chars.length / 2)
  let split = middle
  for (let d = 0; d <= Math.floor(chars.length / 6); d++) {
    const space = [middle - d, middle + d].find((i) => chars[i] === ' ')
    if (space !== undefined) {
      split = space
      break
    }
  }
  return [chars.slice(0, split).join('').trimEnd(), chars.slice(split).join('').trimStart()]
}

export function nameError(raw: string, required: boolean) {
  const value = raw.normalize().trim()
  if (!value) return required ? '보내는 이의 이름을 적어 주세요.' : ''
  if (/[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(value) || !/[^\p{Cf}\p{Mn}\s]/u.test(value)) {
    return '이름에 사용할 수 없는 문자가 있어요.'
  }
  if (value.length > 160 || countCharacters(value) > nameLimit)
    return `이름은 ${nameLimit}자까지 적을 수 있어요.`
  return ''
}

// null means the sender selected a common card. Once the named option
// is selected, an empty name needs attention before preview or sharing.
export function recipientError(to: string | null) {
  if (to === null) return ''
  return to.trim() ? nameError(to, false) : '받는 사람의 이름을 적어 주세요.'
}

export function salutation({ to, id }: Letter) {
  if (!to) return ''
  return to + (greetings[id][0] === 'casual' ? '에게' : ' 님께')
}

export const bodyLimit = 240

export function countCharacters(text: string) {
  if (text.length > 4096) return text.length
  return segmenter ? [...segmenter.segment(text)].length : [...text].length
}

export function messageOf(letter: Letter) {
  return letter.body ?? greetings[letter.id][1]
}

export function bodyError(text: string) {
  if (!/[^\s\p{Cf}\p{Mn}]/u.test(text)) return '편지 내용을 적어 주세요.'
  if (/[\p{Cc}\p{Cs}\u202a-\u202e\u2066-\u2069]/u.test(text.replaceAll('\n', '')))
    return '본문에 사용할 수 없는 문자가 있어요.'
  if (countCharacters(text) > bodyLimit) return '본문은 ' + bodyLimit + '자까지 적을 수 있어요.'
  return ''
}

export function encodeFields(data: string[]) {
  const bytes = new TextEncoder().encode(JSON.stringify(data))
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

export function letterUrl({ from, to, id, body }: Letter, origin: string) {
  const url = new URL('/?open=1', origin)
  url.hash = body === undefined ? 'v1.' + encodeFields([from, to, id]) : 'v2.' + encodeFields([from, to, id, body])
  return url.href
}

// Bound the entire payload, including multi-codepoint emoji in names and text.
export function linkError(letter: Letter) {
  if (letterUrl(letter, 'https://example.org').length > 2000)
    return '링크가 너무 길어요. 이모지나 내용을 조금 줄여 주세요.'
  return ''
}

export function decodeFields(payload: string): string[] | null {
  if (payload.length > 2044 || !/^[A-Za-z0-9_-]+$/.test(payload)) return null
  try {
    const binary = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    if (!Array.isArray(data) || !data.every((x) => typeof x === 'string')) return null
    return encodeFields(data) === payload ? data : null
  } catch {
    return null
  }
}

export function decodeLetter(hash: string): Letter | null {
  if (!/^#v[12]\./.test(hash)) return null
  const data = decodeFields(hash.slice(4))
  if (!data || data.length !== (hash.startsWith('#v2.') ? 4 : 3)) return null
  const [from, to, id, body] = data
  if (body !== undefined && bodyError(body)) return null
  if (!Object.hasOwn(greetings, id) || nameError(from, true) || nameError(to, false)) return null
  const letter = { from: from.trim(), to: to.trim(), id: id as Greeting }
  return body === undefined ? letter : { ...letter, body }
}
