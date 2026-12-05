import { createAssessment } from "@/app/actions/assessments"
import ActionForm from "@/app/dashboard/ActionForm"
import PageHeader from "@/app/dashboard/PageHeader"
import SubmitButton from "@/app/dashboard/SubmitButton"

export default function NewAssessmentPage() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <PageHeader
        title="Create Assessment"
        description="Set up an eligibility assessment for campaigns."
        back={{ href: "/dashboard/assessments", label: "Assessments" }}
      />

      <ActionForm
        action={createAssessment}
        className="card space-y-6 p-4 sm:p-6"
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="min-w-0">
            <label
              htmlFor="title"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              English title
            </label>
            <input
              id="title"
              name="title"
              type="text"
              maxLength={200}
              required
              className="w-full"
            />
          </div>

          <div className="min-w-0">
            <label
              htmlFor="title_am"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Amharic title
            </label>
            <input
              id="title_am"
              name="title_am"
              type="text"
              maxLength={200}
              required
              className="w-full"
            />
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="min-w-0">
            <label
              htmlFor="description"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              English description (optional)
            </label>
            <textarea
              id="description"
              name="description"
              rows={4}
              className="w-full"
            />
          </div>

          <div className="min-w-0">
            <label
              htmlFor="description_am"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Amharic description (optional)
            </label>
            <textarea
              id="description_am"
              name="description_am"
              rows={4}
              className="w-full"
            />
          </div>
        </div>

        <label className="flex items-center gap-3 text-sm text-slate-700">
          <input
            name="is_active"
            type="checkbox"
            defaultChecked
          />
          Active and available for campaigns
        </label>

        <SubmitButton className="btn btn-primary w-full">
          Create Assessment
        </SubmitButton>
      </ActionForm>
    </div>
  )
}
