import { withHandler, requireAuth, json } from "@/server/http/handler";
import { orderRepository } from "@/server/repositories/order.repository";

export const GET = withHandler(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const session = await requireAuth();
  const { id } = await params;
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
