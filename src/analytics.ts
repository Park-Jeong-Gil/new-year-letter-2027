import type { BeforeSend } from '@vercel/analytics/react'
import type { Action } from './activity'

// Shared URLs carry names and the message in the fragment. Both views live at /.
export const publicPageView: BeforeSend = ({ type, url }) => {
  if (type !== 'pageview') return null
  return { type, url: `${new URL(url).origin}/` }
}

// No payload, credentials, draft identifier or URL parameters.
export async function countAction(action: Action | 'visit') {
  if (!import.meta.env.PROD || import.meta.env.VITE_VERCEL_ENV !== 'production') return false
  return fetch('/api/activity', {
    method: 'POST',
    headers: { 'X-Letter-Action': action },
    mode: 'same-origin',
    credentials: 'omit',
    referrerPolicy: 'origin',
    keepalive: true,
  }).then((response) => response.status === 204, () => false)
}

// Mark this browser before the network call so remounts and reloads don't add visits.
// The marker is a constant, never an identifier sent to the server.
export async function recordFirstVisit(record: () => Promise<boolean>) {
  const key = 'newyear:2027:visited'
  try {
    if (window.localStorage.getItem(key)) return
    window.localStorage.setItem(key, '1')
    if (!(await record().catch(() => false))) window.localStorage.removeItem(key)
  } catch {
    // Without storage, skip the increment instead of counting every page load.
  }
}
