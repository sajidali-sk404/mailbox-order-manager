import { withHandler, requireRole, json, type RouteContext } from "@/server/http/handler";
import { orderService } from "@/server/services/order.service";

export const POST = withHandler(async (_req, { params }: { params: RouteContext["params"] }) => {
  const session = await requireRole(["ADMIN"]);
  const { id } = (await params) as { id: string };
  const order = await orderService.retryOrder(id, `user:${session.userId}`);
  return json(order);
});
