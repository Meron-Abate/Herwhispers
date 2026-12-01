import { createHmac, timingSafeEqual } from "node:crypto"

/*
 * One shared admin password (ADMIN_PASSWORD). A session is an expiry
 * timestamp signed with that password, so changing the password signs
 * everyone out.
 */
export const SESSION_COOKIE = "hw_session"
export const SESSION_DAYS = 7

const sign = (value: string) =>
  createHmac("sha256", process.env.ADMIN_PASSWORD ?? "").update(value).digest("hex")

const same = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export function createSession() {
  const expires = String(Date.now() + SESSION_DAYS * 86_400_000)
  return `${expires}.${sign(expires)}`
}

export function isValidSession(token: string | undefined) {
  if (!token || !process.env.ADMIN_PASSWORD) return false
  const [expires, signature = ""] = token.split(".")
  return Number(expires) > Date.now() && same(signature, sign(expires))
}

export function isPasswordCorrect(password: string) {
  const expected = process.env.ADMIN_PASSWORD
  return Boolean(expected) && same(sign(password), sign(expected!))
}

/* Call first in every server action and admin route handler. */
export async function requireAdmin() {
  const { cookies } = await import("next/headers")
  if (!isValidSession((await cookies()).get(SESSION_COOKIE)?.value)) {
    throw new Error("Your session has expired. Sign in again.")
  }
}
