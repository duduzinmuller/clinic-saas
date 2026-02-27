'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { z } from 'zod'

import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { actionClient } from '@/app/lib/next-safe-action'

export const deleteAppointment = actionClient
  .schema(
    z.object({
      id: z.string().uuid(),
    }),
  )
  .action(async ({ parsedInput }) => {
    const session = await auth.api.getSession({
      headers: await headers(),
    })
    if (!session?.user) {
      throw new Error('Unauthorized')
    }
    const appointment = await prisma.appointment.findFirst({
      where: { id: parsedInput.id },
    })
    if (!appointment) {
      throw new Error('Agendamento não encontrado')
    }
    if (appointment.clinicId !== session.user.clinic?.id) {
      throw new Error('Agendamento não encontrado')
    }
    await prisma.appointment.delete({
      where: { id: parsedInput.id },
    })
    revalidatePath('/appointments')
  })
