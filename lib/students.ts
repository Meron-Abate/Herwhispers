import { prisma } from "@/lib/prisma"

type TelegramStudentData = {
  telegramId: bigint
  firstName?: string
  lastName?: string
  username?: string
}

export async function findStudentByTelegramId(
  telegramId: bigint
) {
  return prisma.students.findUnique({
    where: {
      telegram_id: telegramId,
    },
  })
}

export async function getOrCreateStudent(
  data: TelegramStudentData
) {
  const existingStudent =
    await findStudentByTelegramId(data.telegramId)

  if (existingStudent) {
    return existingStudent
  }

  return prisma.students.create({
    data: {
      telegram_id: data.telegramId,
      first_name: data.firstName,
      last_name: data.lastName,
      telegram_username: data.username,
      language: "en",
    },
  })
}

export async function updateStudentLanguage(
  telegramId: bigint,
  language: string
) {
  return prisma.students.upsert({
    where: {
      telegram_id: telegramId,
    },
    update: {
      language,
    },
    create: {
      telegram_id: telegramId,
      language,
    },
  })
}
