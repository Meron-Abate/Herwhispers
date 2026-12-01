import Link from "next/link"
import { prisma } from "@/lib/prisma"
import { completeCampaign } from "@/app/actions/campaigns"

const statusStyles: Record<string, string> = {
DRAFT: "bg-slate-100 text-slate-700",
UPCOMING: "bg-blue-100 text-blue-700",
ACTIVE: "bg-green-100 text-green-700",
PAUSED: "bg-yellow-100 text-yellow-700",
REGISTRATION_CLOSED: "bg-orange-100 text-orange-700",
DISTRIBUTION: "bg-purple-100 text-purple-700",
COMPLETED: "bg-slate-200 text-slate-800",
CANCELLED: "bg-red-100 text-red-700",
}

function formatDate(date: Date | null) {
return date ? date.toLocaleString() : "Not scheduled"
}

export default async function CampaignsPage() {
const campaigns = await prisma.campaigns.findMany({
include: {
assessments: true,
participants: true,
},
orderBy: {
created_at: "desc",
},
})

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Campaigns</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage HerWhispers support campaigns.
          </p>
        </div>

        <Link
          href="/dashboard/campaigns/new"
          className="w-fit rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
        >
          + New Campaign
        </Link>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200/70 bg-white shadow-sm">
        <table className="w-full min-w-[1100px] text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50/80">
            <tr>
              <th className="px-6 py-4 font-semibold text-slate-700">Campaign</th>
              <th className="px-6 py-4 font-semibold text-slate-700">Assessment</th>
              <th className="px-6 py-4 font-semibold text-slate-700">Registration</th>
              <th className="px-6 py-4 font-semibold text-slate-700">Distribution Date</th>
              <th className="px-6 py-4 font-semibold text-slate-700">Participants</th>
              <th className="px-6 py-4 font-semibold text-slate-700">Status</th>
              <th className="px-6 py-4 font-semibold text-slate-700">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {campaigns.map((campaign) => (
              <tr key={campaign.id} className="hover:bg-violet-50/40">
                <td className="px-6 py-5">
                  <div className="font-medium text-slate-900">{campaign.name}</div>
                  <div className="mt-1 max-w-xs text-xs text-slate-500">
                    {campaign.description || "No description provided"}
                  </div>
                </td>

                <td className="px-6 py-5 text-slate-600">
                  {campaign.assessments.title}
                </td>

                <td className="px-6 py-5 text-slate-600">
                  <div>
                    <span className="font-medium">Start: </span>
                    {formatDate(campaign.registration_start)}
                  </div>
                  <div className="mt-2">
                    <span className="font-medium">End: </span>
                    {formatDate(campaign.registration_end)}
                  </div>
                </td>

                <td className="px-6 py-5 text-slate-600">
                  {formatDate(campaign.distribution_date)}
                </td>

                <td className="px-6 py-5 text-slate-600">
                  {campaign.participants.length}
                </td>

                <td className="px-6 py-5">
                  <span
                    className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
                      statusStyles[campaign.status] ?? "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {campaign.status.replace(/_/g, " ")}
                  </span>
                </td>

                <td className="px-6 py-5">
                  {campaign.status === "ACTIVE" ? (
                    <form action={completeCampaign}>
                      <input type="hidden" name="campaignId" value={campaign.id} />
                      <button
                        type="submit"
                        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Complete
                      </button>
                    </form>
                  ) : (
                    <span className="text-sm text-slate-400">—</span>
                  )}
                </td>
              </tr>
            ))}

            {campaigns.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center">
                  <p className="font-medium text-slate-900">No campaigns found</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Create a campaign to see it listed here.
                  </p>
                  <Link
                    href="/dashboard/campaigns/new"
                    className="mt-4 inline-block rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
                  >
                    Create Campaign
                  </Link>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
