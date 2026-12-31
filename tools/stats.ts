import { actions, type Action } from '../src/activity.js'
import { koreaDay, readCounts, readVisitors } from '../server/counts.js'

const keys = Object.keys(actions) as Action[]
const today = koreaDay(Date.now())
const counts = await readCounts()
if (!counts.has(today)) counts.set(today, {})
const days = [...counts.keys()].sort().reverse()
const rows = keys.map((action) => {
  const daily = days.map((day) => counts.get(day)?.[action] ?? 0)
  return {
    항목: actions[action],
    누적: daily.reduce((a, b) => a + b, 0),
    ...Object.fromEntries(days.slice(0, 7).map((day, i) => [day, daily[i]])),
  }
})
console.log('2027 근하신년 · 전체 누적과 최근 기록일 (한국 시간)')
console.log('누적 방문', (await readVisitors()).toLocaleString('ko-KR'))
console.table(rows)
