import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import CategoryBadge from "@/app/dashboard/CategoryBadge"

type PartnerDetailPageProps = {
  params: Promise<{
    id: string
  }>
}

function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  )
}

export default async function PartnerDetailPage({
  params,
}: PartnerDetailPageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const partner = await prisma.partners.findUnique({
    where: { id },
    include: {
      partner_contributions: {
        include: {
          campaigns: true,
          products: true,
        },
        orderBy: { created_at: "desc" },
      },
    },
  })

  if (!partner) {
    notFound()
  }

  const totalContributed = partner.partner_contributions.reduce(
    (sum, contribution) => sum + contribution.quantity,
    0
  )

  const field = (label: string, value: string | null | undefined) => (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1 text-sm text-slate-900">
        {value ?? <span className="text-slate-400">—</span>}
      </p>
    </div>
  )

  return (
    <div>
      <Link
        href="/dashboard/Partners"
        className="text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        ← Back to Partners
      </Link>

      <div className="mt-4 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {partner.company_name}
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Partner details and campaign contributions
          </p>
        </div>

        <div className="flex gap-3">
          <Link
            href={`/dashboard/contributions/new?partner=${partner.id}`}
            className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
          >
            + Record donation
          </Link>

          <Link
            href={`/dashboard/Partners/${partner.id}/edit`}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Edit Partner
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Contact
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {field("Contact person", partner.contact_person)}
            {field("Phone", partner.phone)}
            {field("Email", partner.email)}
            {field("Address", partner.address)}
          </div>
        </div>

        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Details
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {field(
              "Status",
              partner.is_active ? "ACTIVE" : "INACTIVE"
            )}
            {field(
              "Created",
              partner.created_at.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            )}
            {field(
              "Updated",
              partner.updated_at.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            )}
            {field("Contributions", String(partner.partner_contributions.length))}
          </div>
        </div>

        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Total Contributed
          </h2>

          <p className="text-3xl font-bold text-slate-900">
            {totalContributed.toLocaleString()}
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Units across all contributions
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-slate-200/70 bg-white shadow-sm">
        <div className="border-b px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Campaign Contributions
          </h2>
        </div>

        {partner.partner_contributions.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            This partner has not made any contributions yet.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/80">
              <tr>
                <th className="px-6 py-3 font-semibold text-slate-700">
                  Category
                </th>
                <th className="px-6 py-3 font-semibold text-slate-700">
                  Campaign
                </th>
                <th className="px-6 py-3 font-semibold text-slate-700">
                  Quantity
                </th>
                <th className="px-6 py-3 font-semibold text-slate-700">
                  Type
                </th>
                <th className="px-6 py-3 font-semibold text-slate-700">
                  Delivery
                </th>
                <th className="px-6 py-3 font-semibold text-slate-700">
                  Created
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {partner.partner_contributions.map((contribution) => (
                <tr key={contribution.id} className="hover:bg-violet-50/40">
                  <td className="px-6 py-3 font-medium text-slate-900">
                    <CategoryBadge category={contribution.products.category} />
                  </td>
                  <td className="px-6 py-3 text-slate-700">
                    {contribution.campaigns?.name ?? "Shared pool"}
                  </td>
                  <td className="px-6 py-3 text-slate-700">
                    {contribution.quantity.toLocaleString()}
                  </td>
                  <td className="px-6 py-3 text-slate-700">
                    {contribution.contribution_type.replaceAll("_", " ")}
                  </td>
                  <td className="px-6 py-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        contribution.delivery_status === "DELIVERED"
                          ? "bg-green-100 text-green-700"
                          : contribution.delivery_status === "CANCELLED"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {contribution.delivery_status.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-slate-500">
                    {contribution.created_at.toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
