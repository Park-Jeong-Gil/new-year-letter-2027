// The API only transports a finished print. No letter URL, draft or names
// belong in a request parameter, filename or analytics event.
export const maxPngBytes = 4_000_000
export const lifetimeSeconds = 60
export const filePattern = /^[a-f0-9]{64}\.png$/
export const downloadEndpoint = '/api/image'

export async function requestDownload(png: Blob, signal: AbortSignal) {
  if (png.type !== 'image/png' || !png.size || png.size > maxPngBytes) {
    throw new Error('Invalid print')
  }
  const response = await fetch(downloadEndpoint, {
    method: 'POST',
    body: png,
    headers: { 'Content-Type': 'image/png' },
    signal,
    mode: 'same-origin',
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    referrerPolicy: 'origin',
  })
  if (response.status !== 201) throw new Error('Upload unavailable')
  const { file } = await response.json()
  if (typeof file !== 'string' || !filePattern.test(file)) throw new Error('Invalid file')
  return downloadEndpoint + '?file=' + file
}
