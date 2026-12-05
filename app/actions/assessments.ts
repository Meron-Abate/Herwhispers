"use server"

import { requireAdmin } from "@/lib/auth"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { save, type FormState } from "@/lib/forms"

const text = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "").trim()

export async function createAssessment(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const title = text(formData, "title")
  const titleAm = text(formData, "title_am")
  const description = text(formData, "description")
  const descriptionAm = text(formData, "description_am")

  if (!title) return { error: "Assessment title is required." }
  if (!titleAm) return { error: "Amharic assessment title is required." }
  if (title.length > 200 || titleAm.length > 200) {
    return { error: "Assessment titles must be 200 characters or fewer." }
  }

  const failed = await save(() =>
    prisma.assessments.create({
      data: {
        title,
        title_am: titleAm,
        description: description || null,
        description_am: descriptionAm || null,
        is_active: formData.get("is_active") === "on",
      },
    })
  )
  if (failed) return failed

  revalidatePath("/dashboard/assessments")
  redirect("/dashboard/assessments")
}
