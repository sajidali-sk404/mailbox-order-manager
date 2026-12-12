import { prisma } from "@/server/lib/prisma";
import { Provider } from "@prisma/client";
import {
  Status,
  canTransition,
  InvalidTransitionError,
} from "@/server/domain/order-state-machine";
import { orderRepository } from "@/server/repositories/order.repository";
import { userRepository } from "@/server/repositories/user.repository";

type Actor = string; // "user:<id>" or "worker:<id>"

export const orderService = {
  async createOrder(data: {
    userId: string;
    domain: string;
    provider: Provider;
    mailboxCount: number;
    idempotencyKey: string;
  }) {
    const user = await userRepository.findById(data.userId);
    if (!user) throw new Error("USER_NOT_FOUND");

    try {
      const order = await orderRepository.create(data);
      await orderRepository.createMailboxes(order.id, data.mailboxCount);
      await orderRepository.transitionAndAudit({
        orderId: order.id,
        toStatus: Status.PENDING,
        actor: `user:${data.userId}`,
        fromStatus: null,
        note: "Order created",
      });
      return orderRepository.findById(order.id);
    } catch (err) {
      if ((err as { code?: string })?.code === "P2002") {
        const existing = await prisma.order.findFirst({
          where: { userId: data.userId, idempotencyKey: data.idempotencyKey },
          include: {
            mailboxes: { orderBy: { index: "asc" } },
            auditLogs: { orderBy: { createdAt: "desc" } },
          },
        });
        if (existing) return existing;
      }
      throw err;
    }
  },

  async transitionStatus(params: {
    orderId: string;
    toStatus: "PENDING" | "PROVISIONING" | "ACTIVE" | "FAILED";
    actor: Actor;
    note?: string | null;
  }) {
    const order = await orderRepository.findById(params.orderId);
    if (!order) throw new Error("ORDER_NOT_FOUND");

    if (!canTransition(order.status, params.toStatus)) {
      throw new InvalidTransitionError({
        from: order.status,
        to: params.toStatus,
        orderId: params.orderId,
      });
    }

    return orderRepository.transitionAndAudit({
      orderId: params.orderId,
      toStatus: params.toStatus,
      actor: params.actor,
      fromStatus: order.status,
      note: params.note ?? null,
    });
  },

  async retryOrder(orderId: string, actor: Actor) {
    const order = await orderRepository.findById(orderId);
    if (!order) throw new Error("ORDER_NOT_FOUND");
    if (order.status !== "FAILED") {
      throw new InvalidTransitionError({
        from: order.status,
        to: Status.PENDING,
        orderId,
      });
    }

    await prisma.mailbox.updateMany({
      where: { orderId, status: { in: ["FAILED", "PENDING"] } },
      data: { status: "PENDING" },
    });

    return orderRepository.transitionAndAudit({
      orderId,
      toStatus: Status.PENDING,
      actor,
      fromStatus: order.status,
      note: "Admin retry",
    });
  },
};

export type { Actor };
