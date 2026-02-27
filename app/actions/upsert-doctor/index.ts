'use server'

import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'

import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { actionClient } from '@/app/lib/next-safe-action'
import { WeekDay } from '@/generated/prisma/enums'
import { upsertDoctorSchema } from './schema'

dayjs.extend(utc)

const WEEKDAY_ORDER = [
  WeekDay.SUNDAY,
  WeekDay.MONDAY,
  WeekDay.TUESDAY,
  WeekDay.WEDNESDAY,
  WeekDay.THURSDAY,
  WeekDay.FRIDAY,
  WeekDay.SATURDAY,
] as const

function weekDayFromIndex(index: number) {
  return WEEKDAY_ORDER[index]
}

export const upsertDoctor = actionClient
  .schema(upsertDoctorSchema)
  .action(async ({ parsedInput }) => {
    const availableFromTime = parsedInput.availableFromTime
    const availableToTime = parsedInput.availableToTime

    const availableFromTimeUTC = dayjs()
      .set('hour', parseInt(availableFromTime.split(':')[0]))
      .set('minute', parseInt(availableFromTime.split(':')[1]))
      .set('second', parseInt(availableFromTime.split(':')[2] ?? '0', 10))
      .utc()
    const availableToTimeUTC = dayjs()
      .set('hour', parseInt(availableToTime.split(':')[0]))
      .set('minute', parseInt(availableToTime.split(':')[1]))
      .set('second', parseInt(availableToTime.split(':')[2] ?? '0', 10))
      .utc()

    const session = await auth.api.getSession({
      headers: await headers(),
    })
    if (!session?.user) {
      throw new Error('Unauthorized')
    }
    if (!session?.user.clinic?.id) {
      throw new Error('Clinic not found')
    }

    const clinicId = session.user.clinic.id
    const data = {
      name: parsedInput.name,
      clinicId,
      specialty: parsedInput.specialty,
      appointmentPriceInCents: parsedInput.appointmentPriceInCents,
      availableFromWeekDay: weekDayFromIndex(parsedInput.availableFromWeekDay),
      availableToWeekDay: weekDayFromIndex(parsedInput.availableToWeekDay),
      availableFromTime: availableFromTimeUTC.format('HH:mm:ss'),
      availableToTime: availableToTimeUTC.format('HH:mm:ss'),
    }

    if (parsedInput.id) {
      await prisma.doctor.update({
        where: { id: parsedInput.id },
        data,
      })
    } else {
      await prisma.doctor.create({
        data,
      })
    }
    revalidatePath('/doctors')
  })
