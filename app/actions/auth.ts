"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { SESSION_COOKIE, SESSION_DAYS, createSession, isPasswordCorrect } from "@/lib/auth"

/* Only same-site paths, so ?next= can't send someone to another site. */
const safeNext = (next: unknown) =>
  typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard"

export async function login(formData: FormData) {
  const next = safeNext(formData.get("next"))
  if (!isPasswordCorrect(String(formData.get("password") ?? ""))) {
    redirect(`/login?error=1&next=${encodeURIComponent(next)}`)
  }
  ;(await cookies()).set(SESSION_COOKIE, createSession(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  })
  redirect(next)
}

export async function logout() {
  ;(await cookies()).delete(SESSION_COOKIE)
  redirect("/login")
}
