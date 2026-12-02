import React from "react"
import SidebarNav from "./SidebarNav"
import { signOut } from "@/app/login/actions"

/*
 * Every dashboard page reads live data from Postgres, so
 * the whole segment is rendered per request. Without this,
 * `next build` prerenders each page and exhausts the
 * database connection pool.
 */
export const dynamic = "force-dynamic"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#f8f8fd] text-slate-900">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="flex w-60 shrink-0 flex-col bg-[#f2f3fb]">
          <div className="flex items-center gap-3 px-6 pt-6 pb-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-base font-bold text-white shadow-sm">
              H
            </span>
            <div>
              <p className="text-lg font-bold leading-tight tracking-tight text-slate-900">
                HerWhispers
              </p>
              <p className="text-xs text-slate-500">
                Admin Dashboard
              </p>
            </div>
          </div>

          <SidebarNav />
        </aside>

        {/* Main column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar */}
          <header className="flex items-center justify-end gap-4 border-b border-slate-200/70 bg-white/80 px-8 py-4 backdrop-blur">
            <button
              type="button"
              aria-label="Notifications"
              className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.8}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
                />
              </svg>
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-violet-500" />
            </button>

            <form action={signOut}>
              <button
                type="submit"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Sign out
              </button>
            </form>

            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#8b8bb4] text-xs font-bold text-white">
                AD
              </span>
              <span className="text-sm font-medium text-slate-700">
                Admin
              </span>
              <svg
                className="h-4 w-4 text-slate-400"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                />
              </svg>
            </div>
          </header>

          {/* Page content */}
          <main className="flex-1 overflow-y-auto">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
