import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { updateUniversity } from "@/app/actions/universities"

type EditUniversityPageProps = {
  params: Promise<{
    id: string
  }>
}


function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

export default async function EditUniversityPage({
  params,
}: EditUniversityPageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const university = await prisma.universities.findUnique({
    where: { id },
  })

  if (!university) {
    notFound()
  }

  return (
    <div className="max-w-xl">
      <div className="mb-8">
        <Link
          href="/dashboard/universities"
          className="text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          ← Back to Universities
        </Link>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Edit University
        </h1>
      </div>

      <form
        action={updateUniversity}
        className="space-y-6 rounded-xl border bg-white p-6 shadow-sm"
      >
        <input type="hidden" name="id" value={university.id} />

        <div>
          <label
            htmlFor="name"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            University name
          </label>

          <input
            id="name"
            name="name"
            type="text"
            required
            defaultValue={university.name}
            className="w-full rounded-lg border px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2"
          />
        </div>

        <div>
          <label
            htmlFor="code"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Code
          </label>

          <input
            id="code"
            name="code"
            type="text"
            required
            defaultValue={university.code}
            className="w-full rounded-lg border px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2"
          />
        </div>

        <div className="flex items-center gap-3">
          <input
            id="is_active"
            name="is_active"
            type="checkbox"
            defaultChecked={university.is_active}
            className="h-4 w-4"
          />

          <label htmlFor="is_active" className="text-sm text-slate-700">
            Active and accepting students
          </label>
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
        >
          Save Changes
        </button>
      </form>
    </div>
  )
}
