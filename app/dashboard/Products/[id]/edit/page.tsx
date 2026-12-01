import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { updateProduct } from "@/app/actions/products"
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_LABELS,
} from "@/lib/productCategories"

type EditProductPageProps = {
  params: Promise<{
    id: string
  }>
}


function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

export default async function EditProductPage({
  params,
}: EditProductPageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const product = await prisma.products.findUnique({
    where: { id },
  })

  if (!product) {
    notFound()
  }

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
          Edit Product
        </h1>
      </div>

      <form
        action={updateProduct}
        className="space-y-6 rounded-xl border bg-white p-6 shadow-sm"
      >
        <input type="hidden" name="id" value={product.id} />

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
            defaultValue={product.name}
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
            defaultValue={product.description ?? ""}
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
            defaultValue={product.category}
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
            defaultValue={product.unit}
            className="w-full rounded-lg border px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2"
          />
        </div>

        <div className="flex items-center gap-3">
          <input
            id="is_active"
            name="is_active"
            type="checkbox"
            defaultChecked={product.is_active}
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
          Save Changes
        </button>
      </form>
    </div>
  )
}
