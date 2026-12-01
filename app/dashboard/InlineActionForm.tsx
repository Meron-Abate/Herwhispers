"use client"

import { useActionState, type ReactNode } from "react"

export type ActionState = { error?: string; notice?: string }

/** Server-action form that shows the action's returned error or notice below its fields. */
export default function InlineActionForm({
  action,
  className,
  children,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>
  className?: string
  children: ReactNode
}) {
  const [state, formAction] = useActionState(action, {})

  return (
    <form action={formAction} className={className}>
      {children}
      {state.error && (
        <p role="alert" className="basis-full text-sm font-medium text-rose-600">
          {state.error}
        </p>
      )}
      {state.notice && (
        <p role="status" className="basis-full text-xs text-slate-500">
          {state.notice}
        </p>
      )}
    </form>
  )
}
