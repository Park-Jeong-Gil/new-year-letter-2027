import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { lifetimeSeconds, maxPngBytes } from '../src/download.js'

const prefix = 'new-year:2027:png:'
const overhead = 12 + 16 // GCM nonce and authentication tag

// Keep room for the existing counters on the shared free database. Only
// anonymous byte totals and a short-lived per-file retry count are stored.
// Debit before transferring the large payload, including base64 on reads.
const reserve = `
  local size = tonumber(ARGV[1])
  local upload = size > 0
  if not upload then
    size = redis.call('STRLEN', KEYS[1])
    if size == 0 then return 0 end
  end
  local bytes = upload and size or math.ceil(size * 4 / 3)
  local cost = upload and bytes or 1
  local cap = upload and 80000000 or 5
  if tonumber(redis.call('GET', KEYS[2]) or 0) + cost > cap or
     tonumber(redis.call('GET', KEYS[3]) or 0) + bytes > 8000000000 then return -1 end
  if redis.call('INCRBY', KEYS[2], cost) == cost then redis.call('EXPIRE', KEYS[2], 60) end
  if redis.call('INCRBY', KEYS[3], bytes) == bytes then redis.call('EXPIRE', KEYS[3], 2764800) end
  return size
`

async function redis(command: (string | number)[], binary?: Buffer): Promise<unknown> {
  const url = process.env.KV_REST_API_URL
  const token = process.env.KV_REST_API_TOKEN
  if (!url || !token) throw new Error('Storage unavailable')
  const headers = new Headers({ Authorization: 'Bearer ' + token })
  headers.set('Content-Type', binary ? 'application/octet-stream' : 'application/json')
  if (command[0] === 'GET') headers.set('Upstash-Encoding', 'base64')
  const endpoint = binary
    ? '/set/' + encodeURIComponent(String(command[1])) + '?EX=' + lifetimeSeconds
    : ''
  const response = await fetch(url + endpoint, {
    method: 'POST',
    headers,
    body: binary ? new Uint8Array(binary) : JSON.stringify(command),
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(6500),
  })
  if (!response.ok) throw new Error('Storage unavailable')
  const data = await response.json()
  if (data.error) throw new Error('Storage unavailable')
  return data.result
}

// The random capability is never a Redis key. A dump of the temporary
// store alone cannot be used to read the images or reconstruct their URLs.
function lookup(secret: Buffer) {
  return prefix + createHash('sha256').update(secret).digest('hex')
}

async function budget(key: string, size: number) {
  const counter = size ? prefix + 'uploads' : key + ':reads'
  const month = prefix + 'bytes:' + new Date().toISOString().slice(0, 7)
  const result = await redis(['EVAL', reserve, 3, key, counter, month, size])
  if (typeof result !== 'number' || !Number.isSafeInteger(result)) throw new Error('Storage unavailable')
  return result
}

export async function storeImage(png: Buffer) {
  const secret = randomBytes(32)
  const key = lookup(secret)
  const size = png.length + overhead
  if (await budget(key, size) !== size) return null
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', secret, iv)
  const body = Buffer.concat([iv, cipher.update(png), cipher.final(), cipher.getAuthTag()])
  // Set the expiration in the same operation that creates the binary value.
  if (await redis(['SET', key], body) !== 'OK') throw new Error('Storage unavailable')
  return secret.toString('hex') + '.png'
}

export async function loadImage(file: string, head: boolean) {
  const secret = Buffer.from(file.slice(0, -4), 'hex')
  const key = lookup(secret)
  const size = head ? await redis(['STRLEN', key]) : await budget(key, 0)
  if (size === -1) return 'limited'
  if (size === 0) return null
  if (typeof size !== 'number' || size <= overhead || size > maxPngBytes + overhead) {
    throw new Error('Invalid size')
  }
  const length = size - overhead
  if (head) return { length, body: null }
  const value = await redis(['GET', key])
  if (typeof value !== 'string') return null // Expired between the two commands.
  const sealed = Buffer.from(value, 'base64')
  if (sealed.length !== size) throw new Error('Invalid image')
  const decipher = createDecipheriv('aes-256-gcm', secret, sealed.subarray(0, 12))
  decipher.setAuthTag(sealed.subarray(-16))
  const png = Buffer.concat([decipher.update(sealed.subarray(12, -16)), decipher.final()])
  return { length, body: new Uint8Array(png) }
}
