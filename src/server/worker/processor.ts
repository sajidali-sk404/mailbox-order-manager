import { createProvider, type ProviderName, type ProvisionInput } from "@/server/providers/mailbox-provider";
import { orderRepository } from "@/server/repositories/order.repository";
import { orderService } from "@/server/services/order.service";
import type { OrderStatus } from "@prisma/client";

export type ProcessResult = {
  orderId: string;
  status: OrderStatus;
  note: string | null;
};

export const processOrder = async (params: {
  orderId: string;
  userId: string;
  provider: ProviderName;
  mailboxCount: number;
  workerId: string;
}): Promise<ProcessResult> => {
  const { orderId, userId, provider, mailboxCount, workerId } = params;
  const mailboxProvider = createProvider(provider);

  let failedIndex: number | null = null;
  let failureError: string | null = null;

  for (let index = 0; index < mailboxCount; index++) {
    const input: ProvisionInput = { orderId, index };
    const result = await mailboxProvider.provision(input);
    if (!result.ok) {
      failedIndex = index;
      failureError = result.error ?? `${provider} provisioning failed`;
      await orderRepository.updateMailboxStatus(orderId, index, "FAILED");
      break;
    }
    await orderRepository.updateMailboxStatus(orderId, index, "ACTIVE");
  }

  const toStatus: OrderStatus = failedIndex === null ? "ACTIVE" : "FAILED";
  const note =
    failedIndex === null
      ? `All ${mailboxCount} mailboxes provisioned`
      : `Mailbox ${failedIndex} failed: ${failureError}`;

  await orderService.transitionStatus({
    orderId,
    toStatus,
    actor: `worker:${workerId}`,
    note,
  });

  return { orderId, status: toStatus, note };
};
