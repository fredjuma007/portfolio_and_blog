import { cookies } from "next/headers"

export const DESK_SESSION_COOKIE = "fj_desk_session"
export const DESK_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7 // 7 days

interface SessionPayload {
  sub: "admin"
  iat: number
  exp: number
}

const textEncoder = new TextEncoder()
const textDecoder = new TextDecoder()

function toBase64Url(bytes: Uint8Array): string {
  let binary = ""
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4)
    const binary = atob(padded)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    return bytes
  } catch {
    return null
  }
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i]
  }
  return diff === 0
}

async function sha256(value: string): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest("SHA-256", textEncoder.encode(value))
  return new Uint8Array(digest)
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  )
}

export function getAuthEnvStatus(): { configured: boolean; missing: string[] } {
  const missing: string[] = []
  if (!process.env.DESK_ADMIN_PASSWORD?.trim()) missing.push("DESK_ADMIN_PASSWORD")
  if (!process.env.DESK_SESSION_SECRET?.trim()) missing.push("DESK_SESSION_SECRET")
  return { configured: missing.length === 0, missing }
}

export async function verifyAdminPassword(candidate: string): Promise<boolean> {
  const expected = process.env.DESK_ADMIN_PASSWORD
  if (!expected || !candidate) return false
  const [candidateHash, expectedHash] = await Promise.all([sha256(candidate), sha256(expected)])
  return constantTimeEqual(candidateHash, expectedHash)
}

export async function createSessionToken(): Promise<string> {
  const secret = process.env.DESK_SESSION_SECRET
  if (!secret) {
    throw new Error("DESK_SESSION_SECRET is not configured")
  }
  const now = Math.floor(Date.now() / 1000)
  const payload: SessionPayload = {
    sub: "admin",
    iat: now,
    exp: now + DESK_SESSION_TTL_SECONDS,
  }
  const payloadB64 = toBase64Url(textEncoder.encode(JSON.stringify(payload)))
  const key = await importHmacKey(secret)
  const signature = await crypto.subtle.sign("HMAC", key, textEncoder.encode(payloadB64))
  const sigB64 = toBase64Url(new Uint8Array(signature))
  return `${payloadB64}.${sigB64}`
}

export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  const secret = process.env.DESK_SESSION_SECRET
  if (!secret || !token) return false

  const parts = token.split(".")
  if (parts.length !== 2) return false
  const [payloadB64, sigB64] = parts
  if (!payloadB64 || !sigB64) return false

  const sigBytes = fromBase64Url(sigB64)
  const payloadBytes = fromBase64Url(payloadB64)
  if (!sigBytes || !payloadBytes) return false

  try {
    const key = await importHmacKey(secret)
    const validSig = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      textEncoder.encode(payloadB64),
    )
    if (!validSig) return false

    const parsed = JSON.parse(textDecoder.decode(payloadBytes)) as Partial<SessionPayload>
    if (parsed.sub !== "admin" || typeof parsed.exp !== "number") return false
    const now = Math.floor(Date.now() / 1000)
    return parsed.exp > now
  } catch {
    return false
  }
}

export async function isDeskAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies()
  const token = cookieStore.get(DESK_SESSION_COOKIE)?.value
  return verifySessionToken(token)
}
