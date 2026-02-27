'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { auth } from '@/app/lib/auth'
import { prisma } from '@/app/lib/db'

export const createClinic = async (name: string) => {
  const session = await auth.api.getSession({
    headers: await headers(),
  })
  if (!session?.user) {
    throw new Error('Unauthorized')
  }
  const clinic = await prisma.clinic.create({
    data: { name },
  })
  await prisma.usersToClinics.create({
    data: {
      userId: session.user.id,
      clinicId: clinic.id,
    },
  })
  redirect('/dashboard')
}
