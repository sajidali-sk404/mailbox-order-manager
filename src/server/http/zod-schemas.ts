import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password required"),
});

export const createOrderSchema = z.object({
  domain: z
    .string()
    .min(1, "Domain required")
    .regex(/^[a-zA-Z0-9][a-zA-Z0-9.-]*\.[a-zA-Z]{2,}$/, "Invalid domain name"),
  provider: z.enum(["google", "microsoft"]),
  mailboxCount: z.number().int("Must be an integer").min(1, "Minimum 1").max(50, "Maximum 50"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
