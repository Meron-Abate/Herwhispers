"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"

export type AssessmentFormState = {
  ok: boolean
  errors?: Record<string, string>
}

const text = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "").trim()

export async function createAssessment(
  _prev: AssessmentFormState,
  formData: FormData
): Promise<AssessmentFormState> {
  const title = text(formData, "title")
  const titleAm = text(formData, "title_am")
  const description = text(formData, "description")
  const descriptionAm = text(formData, "description_am")
  const errors: Record<string, string> = {}

  if (!title) errors.title = "English assessment title is required."
  if (!titleAm) errors.title_am = "Amharic assessment title is required."
  if (title.length > 200) {
    errors.title = "Assessment titles must be 200 characters or fewer."
  }
  if (titleAm.length > 200) {
    errors.title_am = "Assessment titles must be 200 characters or fewer."
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors }
  }

  await prisma.assessments.create({
    data: {
      title,
      title_am: titleAm,
      description: description || null,
      description_am: descriptionAm || null,
      is_active: formData.get("is_active") === "on",
    },
  })

  revalidatePath("/dashboard/assessments")
  redirect("/dashboard/assessments")
}
