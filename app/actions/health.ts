"use server"

import { requireAdmin } from "@/lib/auth"

import { InlineKeyboard } from "grammy"
import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { assignDoctor } from "@/lib/health"
import { notify } from "@/telegram/notify"
import type { ActionState } from "@/app/dashboard/InlineActionForm"

/** Runs a health mutation, refreshing the page on success and returning failures for inline display. */
async function run(
  mutate: () => Promise<ActionState | void>
): Promise<ActionState> {
  try {
    const result = (await mutate()) ?? {}
    revalidatePath("/dashboard/health")
    return result
  } catch (error) {
    console.error("Health action failed:", error)

    return {
      error:
        (error as { code?: string }).code === "P2002"
          ? "Another doctor already uses this Telegram ID."
          : "Something went wrong. Please try again.",
    }
  }
}

export async function createDoctor(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin()

  const fullName = String(formData.get("full_name") ?? "").trim()
  const telegramIdValue = String(formData.get("telegram_id") ?? "").trim()
  const categoryId = String(formData.get("category_id") ?? "").trim()

  if (!fullName) {
    return { error: "Doctor name is required." }
  }

  if (telegramIdValue && !/^\d+$/.test(telegramIdValue)) {
    return { error: "Telegram ID must be a number." }
  }

  return run(async () => {
    await prisma.doctors.create({
      data: {
        full_name: fullName,
        telegram_id: telegramIdValue ? BigInt(telegramIdValue) : null,
        category_id: categoryId || null,
      },
    })
  })
}

export async function toggleDoctor(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin()

  const id = String(formData.get("id") ?? "").trim()

  return run(async () => {
    const doctor = await prisma.doctors.findUnique({ where: { id } })

    if (!doctor) {
      return { error: "Doctor not found." }
    }

    await prisma.doctors.update({
      where: { id },
      data: { is_active: !doctor.is_active },
    })
  })
}

export async function assignHealthQuestion(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin()

  const questionId = String(formData.get("question_id") ?? "").trim()
  const doctorId = String(formData.get("doctor_id") ?? "").trim()

  if (!questionId || !doctorId) {
    return { error: "Choose a doctor." }
  }

  return run(async () => {
    const doctor = await prisma.doctors.findUnique({
      where: { id: doctorId },
    })

    if (!doctor?.is_active) {
      return { error: "This doctor is inactive or no longer exists." }
    }

    const question = await assignDoctor(questionId, doctorId)

    if (!question) {
      return { error: "This question was already answered or closed." }
    }

    // Notifying the doctor is best-effort; the assignment is already saved.
    if (!doctor.telegram_id) {
      return { notice: "Assigned. The doctor has no Telegram ID, so they were not notified." }
    }

    const sent = await notify(doctor.telegram_id, (api, chatId) =>
      api.sendMessage(
        chatId,
        `New ${question.health_categories.name} question:\n\n${question.question_text}`,
        {
          reply_markup: new InlineKeyboard().text(
            "Reply",
            `hq_reply:${question.id}`
          ),
        }
      )
    )

    return {
      notice: sent
        ? "Assigned and sent to the doctor on Telegram."
        : "Assigned. The doctor could not be notified on Telegram (bot not configured or message failed).",
    }
  })
}

export async function setStoryStatus(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin()

  const id = String(formData.get("id") ?? "").trim()
  const status = String(formData.get("status") ?? "").trim()

  if (status !== "APPROVED" && status !== "REJECTED") {
    return { error: "Invalid status." }
  }

  return run(async () => {
    await prisma.anonymous_stories.update({
      where: { id },
      data: { status },
    })
  })
}
