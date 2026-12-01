import Link from "next/link"
import { createProduct } from "@/app/actions/products"
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_LABELS,
} from "@/lib/productCategories"

export default function NewProductPage() {
  return (
    <div className="max-w-xl">
      <div className="mb-8">
        <Link
          href="/dashboard/Products"
          className="text-sm font-medium text-slate-500 hover:text-slate-900"
        >
          ← Back to Products
        </Link>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
          Add Product
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Add a new product to the inventory.
        </p>
      </div>

      <form
        action={createProduct}
        className="space-y-6 rounded-xl border bg-white p-6 shadow-sm"
      >
        <div>
          <label
            htmlFor="name"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Product name
          </label>

          <input
            id="name"
            name="name"
            type="text"
            required
            placeholder="e.g. Disposable Pads"
            className="w-full rounded-lg border px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2"
          />
        </div>

        <div>
          <label
            htmlFor="description"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Description
            <span className="ml-2 text-xs font-normal text-slate-400">
              Optional
            </span>
          </label>

          <textarea
            id="description"
            name="description"
            rows={3}
            placeholder="Describe this product..."
            className="w-full rounded-lg border px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2"
          />
        </div>

        <div>
          <label
            htmlFor="category"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Category
          </label>

          <select
            id="category"
            name="category"
            defaultValue="DISPOSABLE_PAD"
            className="w-full rounded-lg border bg-white px-4 py-3 text-sm text-slate-900"
          >
            {PRODUCT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {PRODUCT_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="unit"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Unit
          </label>

          <input
            id="unit"
            name="unit"
            type="text"
            defaultValue="piece"
            className="w-full rounded-lg border px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2"
          />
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
            Active product
          </label>
        </div>

        <button
          type="submit"
          className="w-full rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700"
        >
          Add Product
        </button>
      </form>
    </div>
  )
}
