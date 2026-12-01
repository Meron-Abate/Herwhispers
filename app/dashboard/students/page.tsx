import PageHeader from "@/app/dashboard/PageHeader"
import Link from "next/link"
import { prisma } from "@/lib/prisma"
import { formatDate } from "@/lib/format"
import StatusBadge from "@/app/dashboard/StatusBadge"
import DeleteStudentButton from "./DeleteStudentButton"

export default async function StudentsPage() {
  const students = await prisma.students.findMany({
    include: {
      universities: true,
      participants: { select: { id: true } },
    },
    orderBy: {
      created_at: "desc",
    },
  })

  return (
    <div>
      <PageHeader
        title="Students"
        description="Everyone who has used the bot, verified or not"
        actions={
          <>
          <div className="card px-5 py-3">
            <p className="text-xs font-medium text-slate-500">All students</p>
            <p className="text-xl font-bold text-slate-900">
              {students.length}
            </p>
          </div>

          <div className="card px-5 py-3">
            <p className="text-xs font-medium text-slate-500">Participants</p>
            <p className="text-xl font-bold text-emerald-600">
              {students.filter((student) => student.participants.length > 0).length}
            </p>
          </div>

          <div className="card px-5 py-3">
            <p className="text-xs font-medium text-slate-500">Not verified</p>
            <p className="text-xl font-bold text-amber-600">
              {students.filter((student) => student.participants.length === 0).length}
            </p>
          </div>
          </>
        }
      />

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[980px]">
          <thead>
            <tr>
              <th className="px-6 py-3.5">
                Name
              </th>

              <th className="px-6 py-3.5">
                Telegram username
              </th>

              <th className="px-6 py-3.5">
                Phone
              </th>

              <th className="px-6 py-3.5">
                University
              </th>

              <th className="px-6 py-3.5">
                Status
              </th>

              <th className="px-6 py-3.5">
                Registration
              </th>

              <th className="px-6 py-3.5">
                Created
              </th>

              <th className="px-6 py-3.5 text-right">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {students.map((student) => {
              const fullName = [student.first_name, student.last_name]
                .filter(Boolean)
                .join(" ")
              const displayName = fullName || "Unnamed student"
              const initials = fullName
                ? fullName
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()
                : "•"

              return (
                <tr key={student.id} className="relative hover:bg-violet-50/40">
                  <td data-label="Name" className="px-6 py-4 text-sm">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                        {initials}
                      </span>
                      <div>
                        <p className="font-medium text-slate-900">
                          <Link
                            href={`/dashboard/students/${student.id}`}
                            className="after:absolute after:inset-0 hover:underline"
                          >
                            {displayName}
                          </Link>
                        </p>
                        {!fullName && (
                          <p className="text-xs text-slate-400">
                            Telegram ID {String(student.telegram_id)}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td data-label="Telegram username" className="px-6 py-4 text-sm text-slate-900">
                    {student.telegram_username ? (
                      `@${student.telegram_username}`
                    ) : (
                      <span className="text-slate-400">Not linked</span>
                    )}
                  </td>

                  <td data-label="Phone" className="px-6 py-4 text-sm text-slate-900">
                    {student.phone ?? (
                      <span className="text-slate-400">Not provided</span>
                    )}
                  </td>

                  <td data-label="University" className="px-6 py-4 text-sm text-slate-900">
                    {student.universities?.name ? (
                      <span title={student.universities.name} className="block max-w-[16rem] truncate">
                        {student.universities.name}
                      </span>
                    ) : (
                      <span className="text-slate-400">Not assigned</span>
                    )}
                  </td>

                  <td data-label="Status" className="px-6 py-4 text-sm">
                    <StatusBadge status={student.status} />
                  </td>

                  <td data-label="Registration" className="px-6 py-4 text-sm">
                    <StatusBadge
                      status={
                        student.participants.length > 0
                          ? "PARTICIPANT"
                          : "NOT VERIFIED"
                      }
                      tone={
                        student.participants.length > 0 ? "success" : "warning"
                      }
                    />
                  </td>

                  <td data-label="Created" className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                    {formatDate(student.created_at)}
                  </td>

                  <td data-label="Actions" className="whitespace-nowrap px-6 py-4 text-sm">
                    <div className="relative z-10 flex items-center justify-end gap-3">
                      <Link
                        href={`/dashboard/students/${student.id}/edit`}
                        className="-my-1.5 inline-flex py-1.5 font-medium text-violet-700 hover:text-violet-900"
                      >
                        Edit
                      </Link>

                      <DeleteStudentButton
                        studentId={student.id}
                        studentName={displayName}
                      />
                    </div>
                  </td>
                </tr>
              )
            })}

            {students.length === 0 && (
              <tr>
                <td
                  colSpan={8}
                  className="px-6 py-16 text-center"
                >
                  <p className="text-sm font-medium text-slate-900">
                    No students found.
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Students will appear here once they register via Telegram.
                  </p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}