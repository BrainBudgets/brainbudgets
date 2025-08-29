import { prisma } from "@mental-health/database";
import { type User } from "@mental-health/types";
import type { inferAsyncReturnType } from "@trpc/server";
import type { CreateNextContextOptions } from "@trpc/server/adapters/next";

export const createContext = async (opts: CreateNextContextOptions) => {
  const { req, res } = opts;

  async function getUserFromHeader() {
    const authorization = req.headers.authorization;
    
    if (!authorization) {
      return null;
    }

    try {
      const token = authorization.replace("Bearer ", "");
      const session = await prisma.session.findUnique({
        where: { token },
        include: { user: true }
      });

      if (!session || session.expiresAt < new Date()) {
        return null;
      }

      return session.user;
    } catch (error) {
      return null;
    }
  }

  let user = await getUserFromHeader();

  // For testing purposes, create a mock user if none exists
  if (!user && process.env.NODE_ENV === 'development') {
    try {
      user = await prisma.user.findFirst({
        where: { email: 'test@example.com' }
      });

      if (!user) {
        user = await prisma.user.create({
          data: {
            email: 'test@example.com',
            password: 'hashed_password',
            name: 'Test User',
            role: 'PATIENT'
          }
        });
      }
    } catch (error) {
      console.error('Error creating test user:', error);
    }
  }

  return {
    req,
    res,
    prisma,
    user,
  };
};

export type Context = inferAsyncReturnType<typeof createContext>;