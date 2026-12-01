import Link from "next/link"
import { createPartner } from "@/app/actions/partners"
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_LABELS,
} from "@/lib/productCategories"

export default function NewPartnerPage() {
  return (
    <div className="max-w-xl">
      <div className="mb-8">
        <Link
          href="/dashboard/Partners"
          className="text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          ← Back to Partners
        </Link>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Add Partner
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Register a new campaign partner.
        </p>
      </div>

      <form
        action={createPartner}
        className="space-y-6 rounded-xl border bg-white p-6 shadow-sm"
      >
        <div>
          <label
            htmlFor="company_name"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Company name
          </label>

          <input
            id="company_name"
            name="company_name"
            type="text"
            required
            placeholder="e.g. Acme Trading"
            className="w-full rounded-lg border px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2"
          />
        </div>

        <div>
          <label
            htmlFor="contact_person"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Contact person
            <span className="ml-2 text-xs font-normal text-slate-400">
              Optional
            </span>
          </label>

          <input
            id="contact_person"
            name="contact_person"
            type="text"
            className="w-full rounded-lg border px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2"
          />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label
              htmlFor="phone"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Phone
              <span className="ml-2 text-xs font-normal text-slate-400">
                Optional
              </span>
            </label>

            <input
              id="phone"
              name="phone"
              type="tel"
              className="w-full rounded-lg border px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Email
              <span className="ml-2 text-xs font-normal text-slate-400">
                Optional
              </span>
            </label>

            <input
              id="email"
              name="email"
              type="email"
              className="w-full rounded-lg border px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="address"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Address
            <span className="ml-2 text-xs font-normal text-slate-400">
              Optional
            </span>
          </label>

          <textarea
            id="address"
            name="address"
            rows={3}
            className="w-full rounded-lg border px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2"
          />
        </div>

        <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            What did they donate?
          </h2>

          <p className="mt-1 mb-4 text-xs text-slate-500">
            Enter how many of each category. Leave blank for none. These are
            added to the inventory.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {PRODUCT_CATEGORIES.map((category) => (
              <label key={category} className="text-sm">
                <span className="mb-1 block font-medium text-slate-700">
                  {PRODUCT_CATEGORY_LABELS[category]}
                </span>

                <input
                  name={`donation_${category}`}
                  type="number"
                  min={0}
                  step={1}
                  placeholder="0"
                  className="w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-slate-900"
                />
              </label>
            ))}
          </div>

          <label className="mt-4 flex items-center gap-3 text-sm text-slate-700">
            <input
              name="received"
              type="checkbox"
              defaultChecked
              className="h-4 w-4"
            />
            Already received. Add to stock now
          </label>
        </div>

        <div className="flex items-center gap-3">
          <input
            id="is_active"
            name="is_active"
            type="checkbox"
            defaultChecked
            className="h-4 w-4"
          />

          <label htmlFor="is_active" className="text-sm text-slate-700">
            Active partner
          </label>
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
        >
          Add Partner
        </button>
      </form>
    </div>
  )
}
