import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { customSession } from 'better-auth/plugins'
import { PrismaPg } from '@prisma/adapter-pg'

import { PrismaClient } from '../../generated/prisma/client'

const connectionString = process.env.DATABASE_URL!
const adapter = new PrismaPg({ connectionString })
const prisma = new PrismaClient({ adapter })

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),
  plugins: [
    customSession(async ({ user, session }) => {
      const clinics = await prisma.usersToClinics.findMany({
        where: { userId: user.id },
        include: {
          clinic: true,
        },
      })
      const clinic = clinics?.[0]
      return {
        user: {
          ...user,
          clinic: clinic?.clinicId
            ? {
                id: clinic?.clinicId,
                name: clinic?.clinic?.name,
              }
            : undefined,
        },
        session,
      }
    }),
  ],
  user: {
    modelName: 'User',
  },
  emailAndPassword: {
    enabled: true,
  },
})
