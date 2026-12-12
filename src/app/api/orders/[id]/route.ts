import { withHandler, requireAuth, json, type RouteContext } from "@/server/http/handler";
import { orderRepository } from "@/server/repositories/order.repository";

export const GET = withHandler(async (_req, { params }: { params: RouteContext["params"] }) => {
  const session = await requireAuth();
  const { id } = (await params) as { id: string };
  const order = await orderRepository.findById(id);
  if (!order) {
    return json({ error: { code: "NOT_FOUND", message: "Order not found" } }, 404);
  }
  // Customer can only see their own orders; foreign ids return 404 (no leak).
  if (session.role !== "ADMIN" && order.userId !== session.userId) {
    return json({ error: { code: "NOT_FOUND", message: "Order not found" } }, 404);
  }
  return json(order);
});
