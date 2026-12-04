import { Bot, InlineKeyboard, InputFile } from "grammy"
import QRCode from "qrcode"

import { prisma } from "@/lib/prisma"

import {
  getActiveCampaign as fetchActiveCampaign,
} from "@/lib/campaigns"

import {
  getOrCreateStudent as fetchOrCreateStudent,
  updateStudentLanguage,
} from "@/lib/students"

import {
  getAssessmentAttempt,
  createAssessmentAttempt,
  resetAssessmentAttempt,
  saveSingleChoiceAnswer,
  toggleMultipleChoiceAnswer,
} from "@/lib/assessment"

import {
  completeRegistration,
} from "@/lib/registration"

import {
  getActiveHealthCategories,
  setBotState,
  getBotState,
  clearBotState,
  createHealthQuestion,
  createAnonymousStory,
  findDoctorByTelegramId,
  saveDoctorAnswer,
  assignDoctor,
} from "@/lib/health"

import {
  mainMenuKeyboard,
  languageKeyboard,
} from "@/telegram/keyboards/mainMenu"

import { t } from "./i18n"
import {
  PRIVACY_POLICY_HTML,
  PRIVACY_ACCEPT_CALLBACK,
  privacyConsentKeyboard,
} from "./privacy"

export const bot = new Bot(
  process.env.TELEGRAM_BOT_TOKEN!
)

/*
|--------------------------------------------------------------------------
| Short-lived caches
|--------------------------------------------------------------------------
|
| Every button tap used to re-run the campaign status sync, the
| deep campaign query and the student lookup against a remote
| database. Those results barely change, so they are cached for a
| few seconds. Dashboard edits show up in the bot after the TTL.
|
*/

const CAMPAIGN_TTL_MS = 15_000
const STUDENT_TTL_MS = 60_000

let campaignCache: {
  value: Awaited<ReturnType<typeof fetchActiveCampaign>>
  expires: number
} | null = null

async function getActiveCampaign() {
  if (campaignCache && campaignCache.expires > Date.now()) {
    return campaignCache.value
  }

  const value = await fetchActiveCampaign()

  campaignCache = {
    value,
    expires: Date.now() + CAMPAIGN_TTL_MS,
  }

  return value
}

const studentCache = new Map<
  string,
  {
    value: Awaited<ReturnType<typeof fetchOrCreateStudent>>
    expires: number
  }
>()

/**
 * A student deleted from the dashboard must be created again on their
 * next visit, so entry points drop the cached record first.
 */
function forgetStudent(telegramId: number) {
  studentCache.delete(String(telegramId))
}

async function getOrCreateStudent(data: {
  telegramId: bigint
}) {
  const key = data.telegramId.toString()
  const cached = studentCache.get(key)

  if (cached && cached.expires > Date.now()) {
    return cached.value
  }

  const value = await fetchOrCreateStudent(data)

  studentCache.set(key, {
    value,
    expires: Date.now() + STUDENT_TTL_MS,
  })

  return value
}

/*
|--------------------------------------------------------------------------
| Option markers
|--------------------------------------------------------------------------
|
| Single choice questions use radio markers, multiple choice
| questions use checkboxes.
|
*/

const RADIO_OFF = "○"
const RADIO_ON = "◉"
const CHECK_OFF = "☐"
const CHECK_ON = "☑"

function multiChoiceKeyboard(
  question: any,
  selectedOptionIds: Set<string>,
  lang: string = "en"
) {
  const keyboard = new InlineKeyboard()
  const tr = t(lang)

  for (const option of question.answer_options) {
    const marker = selectedOptionIds.has(option.id)
      ? CHECK_ON
      : CHECK_OFF

    const label =
      lang === "am" && option.label_am ? option.label_am : option.label

    keyboard
      .text(`${marker} ${label}`, `multi:${option.id}`)
      .row()
  }

  keyboard.text(tr.btnContinue, `multi_continue:${question.id}`)

  return keyboard
}

/**
 * Reads the currently selected options from the message's own
 * buttons, so a tap can be reflected without waiting for the
 * database.
 */
function selectedFromMessage(ctx: any): Set<string> {
  const selected = new Set<string>()
  const rows =
    ctx.callbackQuery?.message?.reply_markup?.inline_keyboard ?? []

  for (const row of rows) {
    for (const button of row) {
      const match = /^multi:(.+)$/.exec(button.callback_data ?? "")

      if (match && button.text.startsWith(CHECK_ON)) {
        selected.add(match[1])
      }
    }
  }

  return selected
}

/*
|--------------------------------------------------------------------------
| Send Question
|--------------------------------------------------------------------------
|
| This function checks the question type and renders text in the student's
| preferred language (English or Amharic).
|
*/

async function sendQuestion(
  ctx: any,
  campaign: any,
  questionIndex: number,
  attempt: any,
  lang: string = "en"
) {
  const tr = t(lang)
  const questions = campaign.assessments.questions
  const question = questions[questionIndex]

  if (!question) {
    return
  }

  const promptText =
    lang === "am" && question.prompt_am ? question.prompt_am : question.prompt

  /*
  |--------------------------------------------------------------------------
  | SINGLE CHOICE
  |--------------------------------------------------------------------------
  */

  if (question.type === "SINGLE_CHOICE") {
    const keyboard = new InlineKeyboard()

    for (const option of question.answer_options) {
      const label =
        lang === "am" && option.label_am ? option.label_am : option.label

      keyboard
        .text(
          `${RADIO_OFF} ${label}`,
          `answer:${option.id}`
        )
        .row()
    }

    await ctx.reply(
      `${questionIndex + 1}. ${promptText}`,
      {
        reply_markup: keyboard,
      }
    )

    return
  }

  /*
  |--------------------------------------------------------------------------
  | MULTIPLE CHOICE
  |--------------------------------------------------------------------------
  */

  if (question.type === "MULTIPLE_CHOICE") {
    const selectedAnswers =
      attempt.assessment_answers.filter(
        (answer: any) => answer.question_id === question.id
      )

    const selectedOptionIds = new Set(
      selectedAnswers
        .map((answer: any) => answer.answer_option_id)
        .filter(Boolean)
    )

    const keyboard = multiChoiceKeyboard(
      question,
      selectedOptionIds as Set<string>,
      lang
    )

    await ctx.reply(
      `${questionIndex + 1}. ${promptText}\n\n${tr.multiSelectInstruction}`,
      {
        reply_markup: keyboard,
      }
    )

    return
  }

  /*
  |--------------------------------------------------------------------------
  | NUMBER
  |--------------------------------------------------------------------------
  */

  if (question.type === "NUMBER") {
    await ctx.reply(
      `${questionIndex + 1}. ${promptText}\n\n${tr.numberInstruction}`
    )

    return
  }

  /*
  |--------------------------------------------------------------------------
  | UNKNOWN QUESTION TYPE
  |--------------------------------------------------------------------------
  */

  await ctx.reply(`${questionIndex + 1}. ${promptText}`)
}

/*
|--------------------------------------------------------------------------
| Send First Question
|--------------------------------------------------------------------------
*/

async function sendFirstQuestion(
  ctx: any,
  campaign: any,
  attempt: any,
  lang: string = "en"
) {
  await sendQuestion(
    ctx,
    campaign,
    0,
    attempt,
    lang
  )
}

/*
|--------------------------------------------------------------------------
| Privacy consent
|--------------------------------------------------------------------------
|
| Nobody can use the bot until they have tapped "I Agree" on the
| privacy policy. Until then every message or button shows the policy,
| and nothing about them is stored. Doctors are not asked: they
| answer questions, they do not ask them.
|
*/

const consentedUsers = new Set<string>()

async function hasConsented(telegramId: number) {
  const key = String(telegramId)

  if (consentedUsers.has(key)) {
    return true
  }

  const consent = await prisma.bot_privacy_consents.findUnique({
    where: { telegram_id: BigInt(telegramId) },
  })

  if (consent) {
    consentedUsers.add(key)
    return true
  }

  return false
}

async function sendPrivacyPolicy(ctx: any) {
  await ctx.reply(PRIVACY_POLICY_HTML, {
    parse_mode: "HTML",
    reply_markup: privacyConsentKeyboard(),
  })
}

bot.use(async (ctx, next) => {
  if (!ctx.from || ctx.chat?.type !== "private") {
    return next()
  }

  if (
    ctx.callbackQuery?.data === PRIVACY_ACCEPT_CALLBACK ||
    ctx.message?.text?.startsWith("/privacy")
  ) {
    return next()
  }

  if (await hasConsented(ctx.from.id)) {
    return next()
  }

  if (await findDoctorByTelegramId(BigInt(ctx.from.id))) {
    return next()
  }

  if (ctx.callbackQuery) {
    try {
      await ctx.answerCallbackQuery()
    } catch {}
  }

  await sendPrivacyPolicy(ctx)
})

bot.callbackQuery(PRIVACY_ACCEPT_CALLBACK, async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const telegramId = BigInt(ctx.from.id)

  await prisma.bot_privacy_consents.upsert({
    where: { telegram_id: telegramId },
    update: {},
    create: { telegram_id: telegramId },
  })

  consentedUsers.add(String(ctx.from.id))

  // Remove the button so the policy stays in the chat as a record.
  try {
    await ctx.editMessageReplyMarkup({ reply_markup: undefined })
  } catch {}

  await getOrCreateStudent({ telegramId })

  await ctx.reply(
    "✅ Thank you. / እናመሰግናለን።\n\n" +
      "Please choose your preferred language / እባክዎ ቋንቋዎን ይምረጡ:",
    {
      reply_markup: languageKeyboard(),
    }
  )
})

/*
|--------------------------------------------------------------------------
| /start
|--------------------------------------------------------------------------
*/

bot.command("start", async (ctx) => {
  if (ctx.from) {
    forgetStudent(ctx.from.id)
    await clearBotState(BigInt(ctx.from.id))

    const student = await getOrCreateStudent({
      telegramId: BigInt(ctx.from.id),
    })

    // If student has already chosen a language, show welcome & main menu
    // with a prominent Language Switch button.
    // If it's their first time without an explicit choice, prompt language.
    await ctx.reply(
      "Please choose your preferred language / እባክዎ ቋንቋዎን ይምረጡ:",
      {
        reply_markup: languageKeyboard(),
      }
    )
  }
})

/*
|--------------------------------------------------------------------------
| /privacy
|--------------------------------------------------------------------------
*/

bot.command("privacy", async (ctx) => {
  if (ctx.from && !(await hasConsented(ctx.from.id))) {
    await sendPrivacyPolicy(ctx)
    return
  }

  await ctx.reply(PRIVACY_POLICY_HTML, { parse_mode: "HTML" })
})

/*
|--------------------------------------------------------------------------
| /language or /lang command
|--------------------------------------------------------------------------
*/

bot.command(["language", "lang"], async (ctx) => {
  await ctx.reply(
    "Please choose your preferred language / እባክዎ ቋንቋዎን ይምረጡ:",
    {
      reply_markup: languageKeyboard(),
    }
  )
})

/*
|--------------------------------------------------------------------------
| Language Change button callback
|--------------------------------------------------------------------------
*/

bot.callbackQuery("change_language", async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  await ctx.reply(
    "Please choose your preferred language / እባክዎ ቋንቋዎን ይምረጡ:",
    {
      reply_markup: languageKeyboard(),
    }
  )
})

/*
|--------------------------------------------------------------------------
| Set Language Callback (set_lang:en / set_lang:am)
|--------------------------------------------------------------------------
*/

bot.callbackQuery(/^set_lang:(en|am)$/, async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const lang = ctx.match[1]
  const telegramId = BigInt(ctx.from.id)

  await updateStudentLanguage(telegramId, lang)
  forgetStudent(ctx.from.id)

  const tr = t(lang)
  await ctx.reply(tr.languageSet, {
    reply_markup: mainMenuKeyboard(lang),
  })
})

/*
|--------------------------------------------------------------------------
| Doctor / Health Question
|--------------------------------------------------------------------------
*/

const MAX_TEXT_LENGTH = 3000

async function sendCategoryPicker(
  ctx: any,
  prefix: "hq_cat" | "story_cat",
  prompt: string,
  lang: string = "en"
) {
  const tr = t(lang)
  const categories = await getActiveHealthCategories()

  if (categories.length === 0) {
    await ctx.reply(tr.featureNotAvailable)
    return
  }

  const keyboard = new InlineKeyboard()

  for (const category of categories) {
    keyboard.text(category.name, `${prefix}:${category.id}`).row()
  }

  await ctx.reply(prompt, { reply_markup: keyboard })
}

bot.callbackQuery("doctor_question", async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const student = await getOrCreateStudent({
    telegramId: BigInt(ctx.from.id),
  })
  const lang = student?.language || "en"
  const tr = t(lang)

  await sendCategoryPicker(
    ctx,
    "hq_cat",
    lang === "am"
      ? "ጥያቄዎ ስለምንድን ነው? እባክዎ ምድብ ይምረጡ:"
      : "What is your question about? Choose a category:",
    lang
  )
})

bot.callbackQuery(/^hq_cat:(.+)$/, async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const student = await getOrCreateStudent({
    telegramId: BigInt(ctx.from.id),
  })
  const lang = student?.language || "en"

  await setBotState(BigInt(ctx.from.id), "health_question", {
    category_id: ctx.match[1],
  })

  await ctx.reply(
    lang === "am"
      ? "እባክዎ የጤና ጥያቄዎን በአንድ መልእክት ይጻፉ።\n\nስምዎ እና የቴሌግራም መረጃዎ ለዶክተሩ አይገለጽም። መልሱ እዚሁ በቻት ይላክልዎታል።\n\nለመሰረዝ /start ይላኩ።"
      : "Please type your health question in one message.\n\n" +
          "Your name and Telegram details are never shared with the doctor. " +
          "The answer will be sent to you here in this chat.\n\n" +
          "Send /start to cancel."
  )
})

/*
|--------------------------------------------------------------------------
| Anonymous Story
|--------------------------------------------------------------------------
*/

bot.callbackQuery("anonymous_story", async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const student = await getOrCreateStudent({
    telegramId: BigInt(ctx.from.id),
  })
  const lang = student?.language || "en"

  await sendCategoryPicker(
    ctx,
    "story_cat",
    lang === "am"
      ? "ለታሪክዎ የሚስማማውን ምድብ ይምረጡ:"
      : "Choose the category that best fits your story:",
    lang
  )
})

bot.callbackQuery(/^story_cat:(.+)$/, async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const student = await getOrCreateStudent({
    telegramId: BigInt(ctx.from.id),
  })
  const lang = student?.language || "en"

  await setBotState(BigInt(ctx.from.id), "anonymous_story", {
    category_id: ctx.match[1],
  })

  await ctx.reply(
    lang === "am"
      ? "እባክዎ ታሪክዎን በአንድ መልእክት ይጻፉ።\n\nታሪኩ ማንነትዎ ሳይገለጽ ይቀመጣል: ስምዎ ወይም የቴሌግራም አድራሻዎ አይመዘገብም።\n\nለመሰረዝ /start ይላኩ።"
      : "Please type your story in one message.\n\n" +
          "It is saved anonymously: we do not store your name, username or Telegram ID with it.\n\n" +
          "Send /start to cancel."
  )
})

/*
|--------------------------------------------------------------------------
| Doctor reply
|--------------------------------------------------------------------------
*/

bot.callbackQuery(/^hq_reply:(.+)$/, async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  const telegramId = BigInt(ctx.from.id)
  const doctor = await findDoctorByTelegramId(telegramId)

  if (!doctor) {
    await ctx.reply("You are not registered as a doctor.")
    return
  }

  await setBotState(telegramId, "doctor_reply", {
    question_id: ctx.match[1],
    doctor_id: doctor.id,
  })

  await ctx.reply(
    "Type your answer in one message and it will be sent to the student."
  )
})

/**
 * Assigns a doctor to a question and sends it to them on Telegram.
 */
export async function assignAndNotifyDoctor(
  questionId: string,
  doctorId: string
) {
  const question = await assignDoctor(questionId, doctorId)

  if (!question.doctors?.telegram_id) {
    return { notified: false }
  }

  await bot.api.sendMessage(
    question.doctors.telegram_id.toString(),
    `New ${question.health_categories.name} question:\n\n${question.question_text}`,
    {
      reply_markup: new InlineKeyboard().text(
        "Reply",
        `hq_reply:${question.id}`
      ),
    }
  )

  return { notified: true }
}

/*
|--------------------------------------------------------------------------
| Free text: health question, story and doctor reply
|--------------------------------------------------------------------------
*/

bot.on("message:text", async (ctx) => {
  const telegramId = BigInt(ctx.from.id)
  const student = await getOrCreateStudent({ telegramId })
  const lang = student?.language || "en"
  const tr = t(lang)

  const state = await getBotState(telegramId)

  if (!state) {
    await ctx.reply(
      lang === "am" ? "እባክዎ ከማውጫው ውስጥ አንዱን ይምረጡ።" : "Please choose an option from the menu.",
      { reply_markup: mainMenuKeyboard(lang) }
    )
    return
  }

  const text = ctx.message.text.trim()
  const data = state.data as Record<string, string>

  if (text.length > MAX_TEXT_LENGTH) {
    await ctx.reply(tr.textTooLong)
    return
  }

  try {
    if (state.state === "health_question") {
      await createHealthQuestion({
        studentId: student.id,
        categoryId: data.category_id,
        text,
      })

      await clearBotState(telegramId)

      await ctx.reply(tr.questionSubmitted, {
        reply_markup: mainMenuKeyboard(lang),
      })
      return
    }

    if (state.state === "anonymous_story") {
      await createAnonymousStory({
        categoryId: data.category_id,
        text,
      })

      await clearBotState(telegramId)

      await ctx.reply(tr.storySubmitted, {
        reply_markup: mainMenuKeyboard(lang),
      })
      return
    }

    if (state.state === "doctor_reply") {
      const saved = await saveDoctorAnswer({
        questionId: data.question_id,
        doctorId: data.doctor_id,
        text,
      })

      await clearBotState(telegramId)

      if (!saved) {
        await ctx.reply("This question is not assigned to you.")
        return
      }

      await bot.api.sendMessage(
        saved.studentTelegramId.toString(),
        `A doctor answered your question.\n\nYour question:\n${saved.questionText}\n\nAnswer:\n${text}`
      )

      await ctx.reply("Your answer was sent to the student.")
    }
  } catch (error) {
    console.error("TEXT HANDLER ERROR:", error)
    await ctx.reply(tr.genericError)
  }
})

/*
|--------------------------------------------------------------------------
| Get Pad Support
|--------------------------------------------------------------------------
*/

bot.callbackQuery("get_pad_support", async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  forgetStudent(ctx.from.id)

  try {
    const telegramId = BigInt(ctx.from.id)

    const student = await getOrCreateStudent({
      telegramId,
    })

    const lang = student?.language || "en"
    const tr = t(lang)

    const campaign = await getActiveCampaign()

    if (!campaign) {
      await ctx.reply(tr.noActiveCampaign)
      return
    }

    const completedParticipant = await prisma.participants.findFirst({
      where: {
        student_id: student.id,
        campaign_id: campaign.id,
      },
      include: {
        qr_codes: true,
      },
    })

    if (completedParticipant && completedParticipant.qr_codes) {
      const qrBuffer = await QRCode.toBuffer(
        completedParticipant.qr_codes.qr_token,
        {
          width: 400,
          margin: 2,
          errorCorrectionLevel: "H",
        }
      )

      await ctx.replyWithPhoto(
        new InputFile(
          qrBuffer,
          `herwhispers-${completedParticipant.participant_code}.png`
        ),
        {
          caption: tr.alreadyCompleted(completedParticipant.participant_code),
        }
      )

      return
    }

    const existingAttempt = await getAssessmentAttempt(
      student.id,
      campaign.id
    )

    if (
      existingAttempt &&
      existingAttempt.assessment_answers.length > 0
    ) {
      const keyboard = new InlineKeyboard().text(
        tr.btnStartAgain,
        "restart_assessment"
      )

      await ctx.reply(tr.unfinishedRegistration, {
        reply_markup: keyboard,
      })

      return
    }

    let attempt = existingAttempt

    if (!attempt) {
      attempt = await createAssessmentAttempt(
        student.id,
        campaign.id,
        campaign.assessments.id
      )
    }

    await sendFirstQuestion(ctx, campaign, attempt, lang)
  } catch (error) {
    console.error("GET PAD SUPPORT ERROR:", error)
    await ctx.reply("Something went wrong while starting your registration. Please try again.")
  }
})

/*
|--------------------------------------------------------------------------
| Restart Assessment
|--------------------------------------------------------------------------
*/

bot.callbackQuery("restart_assessment", async (ctx) => {
  try {
    await ctx.answerCallbackQuery()
  } catch {}

  forgetStudent(ctx.from.id)

  try {
    const telegramId = BigInt(ctx.from.id)

    const student = await getOrCreateStudent({
      telegramId,
    })

    const lang = student?.language || "en"
    const tr = t(lang)

    const campaign = await getActiveCampaign()

    if (!campaign) {
      await ctx.reply(tr.noActiveCampaign)
      return
    }

    const completedParticipant = await prisma.participants.findFirst({
      where: {
        student_id: student.id,
        campaign_id: campaign.id,
      },
      include: {
        qr_codes: true,
      },
    })

    if (completedParticipant && completedParticipant.qr_codes) {
      await ctx.reply(tr.alreadyCompleted(completedParticipant.participant_code))
      return
    }

    const attempt = await getAssessmentAttempt(student.id, campaign.id)

    if (!attempt) {
      const newAttempt = await createAssessmentAttempt(
        student.id,
        campaign.id,
        campaign.assessments.id
      )

      await sendFirstQuestion(ctx, campaign, newAttempt, lang)
      return
    }

    const resetAttempt = await resetAssessmentAttempt(attempt.id)
    await sendFirstQuestion(ctx, campaign, resetAttempt, lang)
  } catch (error) {
    console.error("RESTART ASSESSMENT ERROR:", error)
    await ctx.reply("Something went wrong while restarting your registration. Please try again.")
  }
})

/*
|--------------------------------------------------------------------------
| Multiple Choice Answer
|--------------------------------------------------------------------------
*/

bot.callbackQuery(/^multi:([^:]+)$/, async (ctx) => {
  ctx.answerCallbackQuery().catch(() => {})

  try {
    const optionId = ctx.match[1]
    const campaign = await getActiveCampaign()

    const question = campaign?.assessments.questions.find((q: any) =>
      q.answer_options.some((o: any) => o.id === optionId)
    )

    if (!campaign || !question) {
      await ctx.reply(
        "This answer is no longer available. Please start the registration again."
      )
      return
    }

    if (question.type !== "MULTIPLE_CHOICE") {
      return
    }

    const student = await getOrCreateStudent({
      telegramId: BigInt(ctx.from.id),
    })
    const lang = student?.language || "en"

    const selected = selectedFromMessage(ctx)

    if (selected.has(optionId)) {
      selected.delete(optionId)
    } else {
      selected.add(optionId)
    }

    const updateButtons = ctx
      .editMessageReplyMarkup({
        reply_markup: multiChoiceKeyboard(question, selected, lang),
      })
      .catch((error) => {
        console.error("Could not update multiple-choice buttons:", error)
      })

    const save = (async () => {
      const attempt = await getAssessmentAttempt(student.id, campaign.id)

      if (!attempt || attempt.submitted_at) {
        return
      }

      await toggleMultipleChoiceAnswer(attempt.id, question.id, optionId)
    })()

    await Promise.all([updateButtons, save])
  } catch (error) {
    console.error("MULTIPLE CHOICE ERROR:", error)
  }
})

/*
|--------------------------------------------------------------------------
| Multiple Choice Continue
|--------------------------------------------------------------------------
*/

bot.callbackQuery(/^multi_continue:([^:]+)$/, async (ctx) => {
  ctx.answerCallbackQuery().catch(() => {})

  try {
    const questionId = ctx.match[1]

    const student = await getOrCreateStudent({
      telegramId: BigInt(ctx.from.id),
    })
    const lang = student?.language || "en"
    const tr = t(lang)

    const campaign = await getActiveCampaign()

    if (!campaign) {
      await ctx.reply(tr.noActiveCampaign)
      return
    }

    const attempt = await getAssessmentAttempt(student.id, campaign.id)

    if (!attempt || attempt.submitted_at) {
      await ctx.reply(tr.registrationNotFound)
      return
    }

    const questions = campaign.assessments.questions
    const questionIndex = questions.findIndex(
      (question: any) => question.id === questionId
    )

    if (questionIndex === -1) {
      await ctx.reply(tr.answerNotAvailable)
      return
    }

    if (questions[questionIndex].type !== "MULTIPLE_CHOICE") {
      return
    }

    const hasSelection = attempt.assessment_answers.some(
      (answer) => answer.question_id === questionId
    )

    if (!hasSelection) {
      await ctx
        .answerCallbackQuery({
          text: tr.selectAtLeastOne,
          show_alert: true,
        })
        .catch(() => {})

      return
    }

    // Lock the answered message so it cannot be continued twice.
    ctx
      .editMessageReplyMarkup({
        reply_markup: new InlineKeyboard(),
      })
      .catch(() => {})

    const nextQuestionIndex = questionIndex + 1

    if (nextQuestionIndex >= questions.length) {
      await finishRegistration(ctx, attempt.id, lang)
      return
    }

    await sendQuestion(ctx, campaign, nextQuestionIndex, attempt, lang)
  } catch (error) {
    console.error("MULTIPLE CHOICE CONTINUE ERROR:", error)
    await ctx.reply("Something went wrong while continuing the assessment. Please try again.")
  }
})

/*
|--------------------------------------------------------------------------
| Single Choice Answer
|--------------------------------------------------------------------------
*/

bot.callbackQuery(/^answer:([^:]+)$/, async (ctx) => {
  ctx.answerCallbackQuery().catch(() => {})

  try {
    const optionId = ctx.match[1]

    const student = await getOrCreateStudent({
      telegramId: BigInt(ctx.from.id),
    })
    const lang = student?.language || "en"
    const tr = t(lang)

    const campaign = await getActiveCampaign()

    if (!campaign) {
      await ctx.reply(tr.noActiveCampaign)
      return
    }

    const questions = campaign.assessments.questions
    const questionIndex = questions.findIndex((q: any) =>
      q.answer_options.some((o: any) => o.id === optionId)
    )

    if (questionIndex === -1) {
      await ctx.reply(tr.answerNotAvailable)
      return
    }

    const question = questions[questionIndex]

    if (question.type !== "SINGLE_CHOICE") {
      return
    }

    const attempt = await getAssessmentAttempt(student.id, campaign.id)

    if (!attempt || attempt.submitted_at) {
      return
    }

    const alreadyAnswered = attempt.assessment_answers.some(
      (answer) => answer.question_id === question.id
    )

    if (alreadyAnswered) {
      return
    }

    // Update the button marker instantly
    const selectedKeyboard = new InlineKeyboard()
    for (const option of question.answer_options) {
      const isSelected = option.id === optionId
      const marker = isSelected ? RADIO_ON : RADIO_OFF
      const label =
        lang === "am" && option.label_am ? option.label_am : option.label

      selectedKeyboard
        .text(`${marker} ${label}`, `answer:${option.id}`)
        .row()
    }

    ctx
      .editMessageReplyMarkup({
        reply_markup: selectedKeyboard,
      })
      .catch(() => {})

    await saveSingleChoiceAnswer(attempt.id, question.id, optionId)

    const nextQuestionIndex = questionIndex + 1

    if (nextQuestionIndex >= questions.length) {
      await finishRegistration(ctx, attempt.id, lang)
      return
    }

    await sendQuestion(ctx, campaign, nextQuestionIndex, attempt, lang)
  } catch (error) {
    console.error("ANSWER CALLBACK ERROR:", error)
    await ctx.reply("Something went wrong while processing your answer. Please try again.")
  }
})

/*
|--------------------------------------------------------------------------
| Finish Registration
|--------------------------------------------------------------------------
|
| Localized completion message and QR code image.
|
*/

async function finishRegistration(
  ctx: any,
  attemptId: string,
  lang: string = "en"
) {
  const tr = t(lang)

  try {
    const registration = await completeRegistration(attemptId)

    if (registration.result === "ELIGIBLE") {
      const qrBuffer = await QRCode.toBuffer(
        registration.qrCode.qr_token,
        {
          width: 400,
          margin: 2,
          errorCorrectionLevel: "H",
        }
      )

      await ctx.replyWithPhoto(
        new InputFile(
          qrBuffer,
          `herwhispers-${registration.participant.participant_code}.png`
        ),
        {
          caption: tr.registrationComplete(registration.participant.participant_code),
        }
      )

      return
    }

    if (registration.result === "NOT_ELIGIBLE") {
      await ctx.reply(
        tr.registrationStatus(
          lang === "am" ? "ብቁ አይደሉም" : "NOT_ELIGIBLE",
          registration.reason
        )
      )

      return
    }

    if (registration.result === "NEEDS_REVIEW") {
      await ctx.reply(
        tr.registrationStatus(
          lang === "am" ? "ግምገማ ያስፈልገዋል" : "NEEDS_REVIEW",
          registration.reason
        )
      )

      return
    }

    if (registration.result === "ALREADY_REGISTERED") {
      if (registration.qrCode?.qr_token) {
        const qrBuffer = await QRCode.toBuffer(
          registration.qrCode.qr_token,
          {
            width: 400,
            margin: 2,
            errorCorrectionLevel: "H",
          }
        )

        await ctx.replyWithPhoto(
          new InputFile(
            qrBuffer,
            `herwhispers-${registration.participant.participant_code}.png`
          ),
          {
            caption: tr.alreadyCompleted(registration.participant.participant_code),
          }
        )
      } else {
        await ctx.reply(
          lang === "am"
            ? "ለዚህ ዘመቻ ምዝገባዎ አስቀድሞ ተጠናቋል።"
            : "Your registration for this campaign is already completed."
        )
      }

      return
    }
  } catch (error) {
    console.error("FINISH REGISTRATION ERROR:", error)
    await ctx.reply(tr.genericError)
  }
}
