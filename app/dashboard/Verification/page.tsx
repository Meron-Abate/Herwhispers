import { prisma } from "@/lib/prisma"
import { VerificationScanner } from "./VerificationScanner"

export const dynamic = "force-dynamic"

export default async function VerificationPage() {
  const participants = await prisma.participants.findMany({
    include: {
      students: true,
      campaigns: true,
      qr_codes: true,
      distributions: true,
      assessment_attempts: true,
    },
    orderBy: {
      registered_at: "desc",
    },
  })

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Distribution & Eligibility Verification
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Scan student QR codes or verify participant codes to confirm eligibility and record product distribution.
        </p>
      </div>

      {/* Interactive Scanner & Lookup Form */}
      <VerificationScanner />

      {/* Registered Participants Directory */}
      <div className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">
          Recent Registered Participants ({participants.length})
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          List of all registered participants across campaigns.
        </p>

        <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {participants.map((participant) => {
            const isDistributed = participant.distributions.length > 0
            const isEligible = participant.assessment_attempts?.result === "ELIGIBLE"

            return (
              <div
                key={participant.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 font-mono">
                      {participant.participant_code}
                    </h3>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isEligible
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {participant.status}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-slate-700">
                    Telegram ID: <span className="font-mono text-xs">{participant.students.telegram_id.toString()}</span>
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Campaign: <span className="font-medium text-slate-700">{participant.campaigns.name}</span>
                  </p>

                  <div className="mt-2">
                    <span className="text-xs text-slate-500">Assessment Score: </span>
                    <span className="text-xs font-bold text-slate-800">
                      {participant.assessment_attempts?.total_score ?? "N/A"} pts
                    </span>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500 block">QR Code:</span>
                    <span className="font-medium text-slate-700">
                      {participant.qr_codes ? "Issued (Active)" : "None"}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block">Distribution:</span>
                    <span
                      className={`font-semibold ${
                        isDistributed ? "text-purple-600" : "text-amber-600"
                      }`}
                    >
                      {isDistributed ? "Collected" : "Awaiting"}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}

          {participants.length === 0 && (
            <div className="col-span-full rounded-xl border bg-white p-10 text-center text-sm text-slate-500">
              No participants found.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}