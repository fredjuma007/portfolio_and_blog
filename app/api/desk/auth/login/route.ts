import { type NextRequest } from "next/server"
import { z } from "zod"
import {
  DESK_SESSION_COOKIE,
  DESK_SESSION_TTL_SECONDS,
  createSessionToken,
  getAuthEnvStatus,
  verifyAdminPassword,
} from "@/lib/desk/auth"
import { getClientIp, privateJson } from "@/lib/desk/api-utils"
import { checkLoginLockout, clearFailedLogins, recordFailedLogin } from "@/lib/desk/d1"

const loginSchema = z.object({
  password: z.string().min(1, "Password is required"),
})

export async function POST(request: NextRequest) {
  const envStatus = getAuthEnvStatus()
  if (!envStatus.configured) {
    return privateJson(
      {
        error: `Desk authentication is not configured. Add ${envStatus.missing.join(", ")} to your environment variables.`,
        missing: envStatus.missing,
      },
      503,
    )
  }

  const ip = getClientIp(request)
  try {
    const lockout = await checkLoginLockout(ip)
    if (lockout.locked) {
      return privateJson(
        {
          error: `Too many failed attempts. Try again in ${Math.ceil(lockout.retryAfterSeconds / 60)} minute(s).`,
          retryAfterSeconds: lockout.retryAfterSeconds,
        },
        429,
      )
    }
  } catch {
    // Allow login even if D1 lockout check is temporarily unavailable/unconfigured
  }

  const body = await request.json().catch(() => null)
  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return privateJson({ error: parsed.error.issues[0]?.message || "Password is required" }, 400)
  }

  const valid = await verifyAdminPassword(parsed.data.password)
  if (!valid) {
    try {
      const failState = await recordFailedLogin(ip)
      if (failState.locked) {
        return privateJson(
          {
            error: "Too many failed attempts. Locked for 15 minutes.",
            retryAfterSeconds: failState.retryAfterSeconds,
          },
          429,
        )
      }
      return privateJson(
        {
          error: `Invalid password (${failState.attemptsRemaining} attempt${failState.attemptsRemaining === 1 ? "" : "s"} remaining).`,
        },
        401,
      )
    } catch {
      return privateJson({ error: "Invalid password" }, 401)
    }
  }

  try {
    await clearFailedLogins(ip)
  } catch {
    // Non-blocking cleanup
  }

  const isHttps =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https"

  const token = await createSessionToken()
  const response = privateJson({ ok: true })
  response.cookies.set(DESK_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    path: "/",
    maxAge: DESK_SESSION_TTL_SECONDS,
  })
  return response
}
