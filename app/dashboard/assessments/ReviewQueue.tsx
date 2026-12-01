import { prisma } from "@/lib/prisma"
import { formatDate } from "@/lib/format"
import { reviewAttempt } from "@/app/actions/review"
import ActionForm from "@/app/dashboard/ActionForm"
import SubmitButton from "@/app/dashboard/SubmitButton"

/** Submitted attempts with result NEEDS_REVIEW (including "no rule matched"), oldest first. */
export default async function ReviewQueue() {
  const attempts = await prisma.assessment_attempts.findMany({
    where: { result: "NEEDS_REVIEW", submitted_at: { not: null } },
    include: {
      students: true,
      campaigns: true,
      assessment_answers: { include: { questions: true } },
    },
    orderBy: { submitted_at: "asc" },
  })

  const options = new Map(
    (
      await prisma.answer_options.findMany({
        where: {
          id: {
            in: attempts.flatMap((attempt) =>
              attempt.assessment_answers.flatMap((a) => a.answer_option_id ?? [])
            ),
          },
        },
      })
    ).map((option) => [option.id, option.label])
  )

  return (
    <section className="mb-8">
      <h2 className="mb-3 text-lg font-semibold text-slate-900">
        Needs review ({attempts.length})
      </h2>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th className="px-6 py-3.5">Student</th>
              <th className="px-6 py-3.5">Campaign</th>
              <th className="px-6 py-3.5">Score</th>
              <th className="px-6 py-3.5">Answers</th>
              <th className="px-6 py-3.5">Submitted</th>
              <th className="px-6 py-3.5 text-right">Decision</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {attempts.map((attempt) => {
              const student = attempt.students
              const byQuestion = new Map<string, typeof attempt.assessment_answers>()

              for (const answer of [...attempt.assessment_answers].sort(
                (a, b) => a.questions.order_index - b.questions.order_index
              )) {
                byQuestion.set(answer.question_id, [...(byQuestion.get(answer.question_id) ?? []), answer])
              }

              const answers = [...byQuestion.values()]

              return (
                <tr key={attempt.id} className="align-top hover:bg-violet-50/40">
                  <td data-label="Student" className="px-6 py-4 text-sm font-medium text-slate-900">
                    {[student.first_name, student.last_name].filter(Boolean).join(" ") ||
                      (student.telegram_username
                        ? `@${student.telegram_username}`
                        : student.telegram_id.toString())}
                  </td>
                  <td data-label="Campaign" className="px-6 py-4 text-sm text-slate-600">
                    {attempt.campaigns.name}
                  </td>
                  <td data-label="Score" className="px-6 py-4 text-sm text-slate-700">
                    {attempt.total_score}
                  </td>
                  <td data-label="Answers" className="max-w-md px-6 py-4 text-sm text-slate-600">
                    <ol className="space-y-1">
                      {answers.map((group) => (
                        <li key={group[0].question_id}>
                          <span className="text-slate-900">{group[0].questions.prompt}</span>{" "}
                          {group
                            .map((a) =>
                              a.answer_option_id
                                ? options.get(a.answer_option_id)
                                : a.number_value?.toString()
                            )
                            .join(", ")}
                        </li>
                      ))}
                    </ol>
                  </td>
                  <td data-label="Submitted" className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                    {formatDate(attempt.submitted_at)}
                  </td>
                  <td data-label="Decision" className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      {(["ELIGIBLE", "NOT_ELIGIBLE"] as const).map((decision) => (
                        <ActionForm key={decision} action={reviewAttempt}>
                          <input type="hidden" name="attempt_id" value={attempt.id} />
                          <input type="hidden" name="decision" value={decision} />
                          {decision === "ELIGIBLE" ? (
                            <SubmitButton
                              className="btn btn-primary btn-sm"
                              confirm="Approve this student? They'll be registered and sent their QR code."
                            >
                              Approve
                            </SubmitButton>
                          ) : (
                            <SubmitButton
                              className="btn btn-danger btn-sm"
                              confirm="Reject this student for this campaign? The result is final."
                            >
                              Reject
                            </SubmitButton>
                          )}
                        </ActionForm>
                      ))}
                    </div>
                  </td>
                </tr>
              )
            })}

            {attempts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                  No attempts are waiting for review.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
