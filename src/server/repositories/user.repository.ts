import { prisma } from "@/server/lib/prisma";
import { User, Role } from "@prisma/client";

export type CreateUserInput = {
  email: string;
  passwordHash: string;
  role?: Role;
};

export const userRepository = {
  findByEmail: (email: string) =>
    prisma.user.findUnique({ where: { email } }),

  findById: (id: string) =>
    prisma.user.findUnique({ where: { id } }),

  create: ({ email, passwordHash, role = "CUSTOMER" }: CreateUserInput) =>
    prisma.user.create({
      data: { email, passwordHash, role },
    }),
};

export type { User };
