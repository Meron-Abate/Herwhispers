"use server"

import { requireAdmin } from "@/lib/auth"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { registerParticipant } from "@/lib/registration"
import { notify, qrPhoto } from "@/telegram/notify"
import { t } from "@/telegram/i18n"
import type { ActionState } from "@/app/dashboard/InlineActionForm"

/**
 * Approves (ELIGIBLE: registers the participant with a QR code, like the
 * bot does) or rejects (NOT_ELIGIBLE) an attempt that needs review, then
 * tells the student on Telegram when the bot is configured.
 */
export async function reviewAttempt(
  _state: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin()

  const id = String(formData.get("attempt_id") ?? "")
  const decision = formData.get("decision")

  if (decision !== "ELIGIBLE" && decision !== "NOT_ELIGIBLE") {
    return { error: "Invalid decision." }
  }

  try {
    const reason =
      decision === "ELIGIBLE" ? "Approved after review." : "Not approved after review."

    // Only a submitted attempt still waiting for review can be decided, once.
    const { count } = await prisma.assessment_attempts.updateMany({
      where: { id, result: "NEEDS_REVIEW", submitted_at: { not: null } },
      data: { result: decision, result_reason: reason },
    })

    if (count === 0) {
      return { error: "This attempt was already reviewed." }
    }

    const attempt = await prisma.assessment_attempts.findUniqueOrThrow({
      where: { id },
      include: { students: true },
    })
    const tr = t(attempt.students.language)
    const chatId = attempt.students.telegram_id

    if (decision === "ELIGIBLE") {
      const { participant, qrCode } = await registerParticipant(attempt)
      const code = participant.participant_code

      await notify(chatId, async (api, chat) =>
        api.sendPhoto(chat, await qrPhoto(qrCode.qr_token, code), {
          caption: tr.registrationComplete(code),
        })
      )
    } else {
      await notify(chatId, (api, chat) =>
        api.sendMessage(chat, tr.registrationStatus(tr.resultLabel.NOT_ELIGIBLE, reason))
      )
    }

    revalidatePath("/dashboard/assessments")
    return {}
  } catch (error) {
    console.error("Review failed:", error)
    return { error: "Something went wrong. Please try again." }
  }
}
