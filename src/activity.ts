export const actions = {
  created: '연하장 완성',
  copied: '링크 복사',
  share: '공유 버튼',
  opened: '받은 편지 첫 열람',
  drawn: '운세 뽑기',
  save: '이미지 저장 버튼',
} as const

export type Action = keyof typeof actions
export const publicMinimum = 10
export type PublicCounts = { visitors: number } | { opened: number; drawn: number }

export function validCounts(value: unknown): value is PublicCounts {
  if (!value || typeof value !== 'object') return false
  const valid = (n: unknown, minimum: number) =>
    typeof n === 'number' && Number.isSafeInteger(n) && n >= minimum
  if ('visitors' in value) return valid(value.visitors, 1)
  return 'opened' in value && 'drawn' in value &&
    valid(value.opened, publicMinimum) && valid(value.drawn, publicMinimum)
}
