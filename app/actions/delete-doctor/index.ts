'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { z } from 'zod'

import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { actionClient } from '@/app/lib/next-safe-action'

export const deleteDoctor = actionClient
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
    const doctor = await prisma.doctor.findFirst({
      where: { id: parsedInput.id },
    })
    if (!doctor) {
      throw new Error('Médico não encontrado')
    }
    if (doctor.clinicId !== session.user.clinic?.id) {
      throw new Error('Médico não encontrado')
    }
    await prisma.doctor.delete({
      where: { id: parsedInput.id },
    })
    revalidatePath('/doctors')
  })
