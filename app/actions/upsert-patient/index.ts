'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'

import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'
import { actionClient } from '@/app/lib/next-safe-action'
import { upsertPatientSchema } from './schema'

export const upsertPatient = actionClient
  .schema(upsertPatientSchema)
  .action(async ({ parsedInput }) => {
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
      email: parsedInput.email,
      phoneNumber: parsedInput.phoneNumber,
      sex: parsedInput.sex,
      clinicId,
    }

    if (parsedInput.id) {
      await prisma.patient.update({
        where: { id: parsedInput.id },
        data,
      })
    } else {
      await prisma.patient.create({
        data,
      })
    }
    revalidatePath('/patients')
  })
