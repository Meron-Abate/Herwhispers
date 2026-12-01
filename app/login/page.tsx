import type { Metadata } from "next"
import { login } from "@/app/actions/auth"
import SubmitButton from "@/app/dashboard/SubmitButton"

export const metadata: Metadata = { title: "Sign in" }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>
}) {
  const { error, next } = await searchParams

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8f8fd] p-4">
      <form action={login} className="card w-full max-w-sm space-y-5 p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 font-bold text-white">
            H
          </span>
          <div>
            <h1 className="text-lg font-bold tracking-tight">HerWhispers</h1>
            <p className="text-sm text-slate-500">Sign in to the admin dashboard</p>
          </div>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Admin password</span>
          <input
            name="password"
            type="password"
            required
            autoFocus
            autoComplete="current-password"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "login-error" : undefined}
            className="w-full"
          />
        </label>

        {error && (
          <p id="login-error" role="alert" className="text-sm text-rose-600">
            That password isn&apos;t right. Try again.
          </p>
        )}

        <input type="hidden" name="next" value={next ?? "/dashboard"} />
        <SubmitButton className="btn btn-primary w-full">Sign in</SubmitButton>
      </form>
    </main>
  )
}
