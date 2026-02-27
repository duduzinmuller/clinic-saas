'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { z } from 'zod'

import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { actionClient } from '@/app/lib/next-safe-action'

export const deletePatient = actionClient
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
    const patient = await prisma.patient.findFirst({
      where: { id: parsedInput.id },
    })
    if (!patient) {
      throw new Error('Paciente não encontrado')
    }
    if (patient.clinicId !== session.user.clinic?.id) {
      throw new Error('Paciente não encontrado')
    }
    await prisma.patient.delete({
      where: { id: parsedInput.id },
    })
    revalidatePath('/patients')
  })
