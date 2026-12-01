import { NextResponse, type NextRequest } from "next/server"
import { SESSION_COOKIE, isValidSession } from "@/lib/auth"

/* Everything except the sign-in page, the Telegram webhook and static files needs a session. */
export function proxy(request: NextRequest) {
  if (isValidSession(request.cookies.get(SESSION_COOKIE)?.value)) return

  const { pathname, search } = request.nextUrl
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 })
  }
  const login = new URL("/login", request.url)
  login.searchParams.set("next", pathname + search)
  return NextResponse.redirect(login)
}

export const config = {
  matcher: ["/((?!login|api/telegram/webhook|_next/static|_next/image|favicon.ico).*)"],
}
