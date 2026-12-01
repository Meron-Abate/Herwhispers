import Link from "next/link"
import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { deleteUniversity } from "@/app/actions/universities"
import SubmitButton from "@/app/dashboard/SubmitButton"

export default async function UniversitiesPage() {
  const universities = await prisma.universities.findMany({
    include: {
      students: true,
    },
    orderBy: {
      name: "asc",
    },
  })

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Universities
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage participating universities
          </p>
        </div>

        <Link
          href="/dashboard/universities/new"
          className="btn btn-primary"
        >
          + New University
        </Link>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th className="px-6 py-3.5">
                University
              </th>

              <th className="px-6 py-3.5">
                Code
              </th>

              <th className="px-6 py-3.5">
                Students
              </th>

              <th className="px-6 py-3.5">
                Status
              </th>

              <th className="px-6 py-3.5 text-right">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {universities.map((university) => (
              <tr key={university.id} className="hover:bg-violet-50/40">
                <td className="px-6 py-4 text-sm font-medium text-slate-900">
                  <Link
                    href={`/dashboard/universities/${university.id}`}
                    className="hover:underline"
                  >
                    {university.name}
                  </Link>
                </td>

                <td className="px-6 py-4 text-sm text-slate-600">
                  {university.code}
                </td>

                <td className="px-6 py-4 text-sm text-slate-600">
                  {university.students.length}
                </td>

                <td className="px-6 py-4 text-sm">
                  <StatusBadge status={university.is_active ? "Active" : "Inactive"} />
                </td>

                <td className="px-6 py-4 text-sm">
                  <div className="flex items-center justify-end gap-3">
                    <Link
                      href={`/dashboard/universities/${university.id}/edit`}
                      className="font-medium text-slate-900 hover:underline"
                    >
                      Edit
                    </Link>

                    <form action={deleteUniversity}>
                      <input type="hidden" name="id" value={university.id} />

                      <SubmitButton
                        className="font-medium text-red-600 hover:underline"
                        confirm={`Delete ${university.name}? This can't be undone.`}
                      >
                        Delete
                      </SubmitButton>
                    </form>
                  </div>
                </td>
              </tr>
            ))}

            {universities.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-10 text-center text-sm text-slate-500"
                >
                  No universities found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
