type DateLike = Date | string | null | undefined

const date = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
})

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})

/** "21 Nov 2026" ("—" when missing) */
export function formatDate(d: DateLike) {
  return d ? date.format(new Date(d)) : "—"
}

/** "21 Nov 2026, 13:50" ("—" when missing) */
export function formatDateTime(d: DateLike) {
  return d ? dateTime.format(new Date(d)) : "—"
}

/** plural(1, "month") → "1 month", plural(2, "month") → "2 months"; words already ending in "s" (e.g. "pcs") are left alone */
export function plural(n: number, word: string) {
  return `${n.toLocaleString()} ${word}${n === 1 || word.endsWith("s") ? "" : "s"}`
}
