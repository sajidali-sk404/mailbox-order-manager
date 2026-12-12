import { withHandler, requireRole, json } from "@/server/http/handler";
import { orderService } from "@/server/services/order.service";

export const POST = withHandler(async (req, { params }: { params: Promise<{ id: string }> }) => {
  const session = await requireRole(["ADMIN"]);
  const { id } = await params;
  const order = await orderService.retryOrder(id, `user:${session.userId}`);
  return json(order);
});
