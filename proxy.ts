import { NextResponse, type NextRequest } from "next/server"
import { DESK_SESSION_COOKIE, verifySessionToken } from "@/lib/desk/auth"

const PRIVATE_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow, noarchive, nosnippet",
  "Cache-Control": "private, no-store, max-age=0",
}

function applyPrivateHeaders(response: NextResponse): NextResponse {
  for (const [key, value] of Object.entries(PRIVATE_HEADERS)) {
    response.headers.set(key, value)
  }
  return response
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Gate all protected desk API endpoints at the edge/proxy layer as well as in each route handler
  if (
    pathname.startsWith("/api/desk") &&
    !pathname.startsWith("/api/desk/auth/login") &&
    !pathname.startsWith("/api/desk/auth/logout")
  ) {
    const token = request.cookies.get(DESK_SESSION_COOKIE)?.value
    const authenticated = await verifySessionToken(token)
    if (!authenticated) {
      return applyPrivateHeaders(
        NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
      )
    }
  }

  return applyPrivateHeaders(NextResponse.next())
}

export const config = {
  matcher: ["/desk/:path*", "/api/desk/:path*"],
}
