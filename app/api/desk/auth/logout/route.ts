import { type NextRequest } from "next/server"
import { DESK_SESSION_COOKIE } from "@/lib/desk/auth"
import { privateJson } from "@/lib/desk/api-utils"

export async function POST(request: NextRequest) {
  const isHttps =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https"

  const response = privateJson({ ok: true })
  response.cookies.set(DESK_SESSION_COOKIE, "", {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  })
  return response
}
