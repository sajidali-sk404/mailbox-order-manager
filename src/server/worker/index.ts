import { orderRepository } from "@/server/repositories/order.repository";
import { processOrder } from "@/server/worker/processor";
import type { ProviderName } from "@/server/providers/mailbox-provider";

const POLL_INTERVAL_MS = 2000;
const STALE_MINUTES = 5;

let running = true;

const shutdown = () => {
  running = false;
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

const workerId = crypto.randomUUID();

const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const claimOrder = async () => {
  const rows = await orderRepository.claimPendingOrder(workerId);
  return (rows as Array<{ id: string }>)[0]?.id ?? null;
};

const handleOrder = async (orderId: string) => {
  const order = await orderRepository.findById(orderId);
  if (!order) return;
  await processOrder({
    orderId: order.id,
    userId: order.userId,
    provider: order.provider as ProviderName,
    mailboxCount: order.mailboxCount,
    workerId,
  });
};

export const runWorker = async () => {
  // Recover orders left PROVISIONING by a crashed worker on startup.
  await orderRepository.recoverStale(STALE_MINUTES);

  while (running) {
    const orderId = await claimOrder();
    if (orderId) {
      await handleOrder(orderId);
      continue;
    }
    // Recover stale orders each idle cycle too.
    await orderRepository.recoverStale(STALE_MINUTES);
    await sleep(POLL_INTERVAL_MS);
  }
};

if (process.env.NODE_ENV !== "test") {
  runWorker().catch((err) => {
    console.error("worker fatal:", err);
    process.exit(1);
  });
}

export { workerId, POLL_INTERVAL_MS, STALE_MINUTES };
