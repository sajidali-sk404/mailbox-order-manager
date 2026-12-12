import { withHandler, requireRole, json } from "@/server/http/handler";
import { orderRepository } from "@/server/repositories/order.repository";
import { z } from "zod";

const listQuerySchema = z.object({
  status: z.enum(["PENDING", "PROVISIONING", "ACTIVE", "FAILED"]).optional(),
  provider: z.enum(["google", "microsoft"]).optional(),
  cursor: z.string().optional(),
  take: z.coerce.number().min(1).max(100).default(20),
});

export const GET = withHandler(async (req) => {
  const session = await requireRole(["ADMIN"]);
  const { searchParams } = new URL(req.url);
  const query = listQuerySchema.parse({
    status: searchParams.get("status") ?? undefined,
    provider: searchParams.get("provider") ?? undefined,
    cursor: searchParams.get("cursor") ?? undefined,
    take: searchParams.get("take") ?? "20",
  });
  const orders = await orderRepository.listAdmin({
    status: query.status,
    provider: query.provider,
    cursor: query.cursor,
    take: query.take,
  });
  const nextCursor = orders.length === query.take ? orders[orders.length - 1]?.id : null;
  return json({ orders, nextCursor });
});
