import { withHandler, requireAuth, json } from "@/server/http/handler";
import { createOrderSchema } from "@/server/http/zod-schemas";
import { orderService } from "@/server/services/order.service";
import { orderRepository } from "@/server/repositories/order.repository";

export const POST = withHandler(async (req) => {
  const session = await requireAuth();
  const idempotencyKey = req.headers.get("idempotency-key");
  if (!idempotencyKey) {
    return json(
      { error: { code: "VALIDATION_ERROR", message: "Idempotency-Key header required" } },
      400,
    );
  }
  const body = createOrderSchema.parse(await req.json());
  const order = await orderService.createOrder({
    userId: session.userId,
    domain: body.domain,
    provider: body.provider,
    mailboxCount: body.mailboxCount,
    idempotencyKey,
  });
  return json(order, 201);
});
