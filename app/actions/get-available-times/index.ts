'use server'

import dayjs from 'dayjs'
import timezone from 'dayjs/plugin/timezone'
import utc from 'dayjs/plugin/utc'
import { headers } from 'next/headers'
import { z } from 'zod'

import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { actionClient } from '@/app/lib/next-safe-action'
import { generateTimeSlots } from '@/app/helpers/time'
import { WeekDay } from '@/generated/prisma/enums'

dayjs.extend(utc)
dayjs.extend(timezone)

const WEEKDAY_ORDER: (typeof WeekDay)[keyof typeof WeekDay][] = [
  WeekDay.SUNDAY,
  WeekDay.MONDAY,
  WeekDay.TUESDAY,
  WeekDay.WEDNESDAY,
  WeekDay.THURSDAY,
  WeekDay.FRIDAY,
  WeekDay.SATURDAY,
]

export const getAvailableTimes = actionClient
  .schema(
    z.object({
      doctorId: z.string(),
      date: z.string(), // YYYY-MM-DD
    }),
  )
  .action(async ({ parsedInput }) => {
    const session = await auth.api.getSession({
      headers: await headers(),
    })
    if (!session) {
      throw new Error('Unauthorized')
    }
    if (!session.user.clinic) {
      throw new Error('Clínica não encontrada')
    }
    const doctor = await prisma.doctor.findFirst({
      where: { id: parsedInput.doctorId },
    })
    if (!doctor) {
      throw new Error('Médico não encontrado')
    }
    const selectedDayIndex = dayjs(parsedInput.date).day()
    const fromIndex = WEEKDAY_ORDER.indexOf(doctor.availableFromWeekDay)
    const toIndex = WEEKDAY_ORDER.indexOf(doctor.availableToWeekDay)
    const doctorIsAvailable = selectedDayIndex >= fromIndex && selectedDayIndex <= toIndex
    if (!doctorIsAvailable) {
      return []
    }
    const appointments = await prisma.appointment.findMany({
      where: { doctorId: parsedInput.doctorId },
    })
    const appointmentsOnSelectedDate = appointments
      .filter((appointment) => {
        return dayjs(appointment.date).isSame(parsedInput.date, 'day')
      })
      .map((appointment) => dayjs(appointment.date).format('HH:mm:ss'))
    const timeSlots = generateTimeSlots()

    const doctorAvailableFrom = dayjs()
      .utc()
      .set('hour', Number(doctor.availableFromTime.split(':')[0]))
      .set('minute', Number(doctor.availableFromTime.split(':')[1]))
      .set('second', 0)
      .local()
    const doctorAvailableTo = dayjs()
      .utc()
      .set('hour', Number(doctor.availableToTime.split(':')[0]))
      .set('minute', Number(doctor.availableToTime.split(':')[1]))
      .set('second', 0)
      .local()
    const doctorTimeSlots = timeSlots.filter((time) => {
      const date = dayjs()
        .utc()
        .set('hour', Number(time.split(':')[0]))
        .set('minute', Number(time.split(':')[1]))
        .set('second', 0)

      return (
        date.format('HH:mm:ss') >= doctorAvailableFrom.format('HH:mm:ss') &&
        date.format('HH:mm:ss') <= doctorAvailableTo.format('HH:mm:ss')
      )
    })
    return doctorTimeSlots.map((time) => {
      return {
        value: time,
        available: !appointmentsOnSelectedDate.includes(time),
        label: time.substring(0, 5),
      }
    })
  })
