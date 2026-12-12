import { prisma } from "@/server/lib/prisma";
import {
  Order,
  Mailbox,
  AuditLog,
  OrderStatus,
  MailboxStatus,
  Provider,
} from "@prisma/client";

type OrderWithRelations = Order & {
  mailboxes: Mailbox[];
  auditLogs: AuditLog[];
};

export const orderRepository = {
  findById: (id: string) =>
    prisma.order.findUnique({
      where: { id },
      include: {
        mailboxes: { orderBy: { index: "asc" } },
        auditLogs: { orderBy: { createdAt: "desc" } },
      },
    }) as Promise<OrderWithRelations | null>,

  findByIdAndUser: (id: string, userId: string) =>
    prisma.order.findUnique({
      where: { id, userId },
      include: { mailboxes: { orderBy: { index: "asc" } } },
    }),

  listCustomer: (userId: string) =>
    prisma.order.findMany({
      where: { userId },
      include: { mailboxes: { orderBy: { index: "asc" } } },
      orderBy: { createdAt: "desc" },
    }),

  listAdmin: ({
    status,
    provider,
    cursor,
    take,
  }: {
    status?: OrderStatus;
    provider?: Provider;
    cursor?: string;
    take?: number;
  }) =>
    prisma.order.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(provider ? { provider } : {}),
      },
      include: {
        user: true,
        mailboxes: { orderBy: { index: "asc" } },
      },
      orderBy: { createdAt: "desc" },
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      take: take ?? 20,
    }),

  create: (data: {
    userId: string;
    domain: string;
    provider: Provider;
    mailboxCount: number;
    idempotencyKey: string;
  }) =>
    prisma.order.create({
      data: {
        userId: data.userId,
        domain: data.domain,
        provider: data.provider,
        mailboxCount: data.mailboxCount,
        idempotencyKey: data.idempotencyKey,
      },
      include: { mailboxes: true, auditLogs: true },
    }),

  createMailboxes: (orderId: string, count: number) =>
    prisma.mailbox.createMany({
      data: Array.from({ length: count }, (_, i) => ({ orderId, index: i })),
    }),

  transitionAndAudit: async (params: {
    orderId: string;
    toStatus: OrderStatus;
    actor: string;
    fromStatus?: OrderStatus | null;
    note?: string | null;
  }) =>
    prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: params.orderId },
      });
      if (!order) throw new Error("ORDER_NOT_FOUND");
      const fromStatus = order.status;
      const updated = await tx.order.update({
        where: { id: params.orderId },
        data: { status: params.toStatus },
      });
      await tx.auditLog.create({
        data: {
          orderId: params.orderId,
          fromStatus: fromStatus ?? undefined,
          toStatus: params.toStatus,
          actor: params.actor,
          note: params.note ?? undefined,
        },
      });
      return { order: updated, fromStatus, toStatus: params.toStatus };
    }),

  claimPendingOrder: (lockedBy: string) =>
    prisma.$queryRawUnsafe<Array<{ id: string }>>(
      `WITH locked AS (
        SELECT id FROM "Order"
        WHERE status = 'PENDING'
        ORDER BY createdAt ASC
        LIMIT 1
        FOR UPDATE SKIP LOCKED
      )
      UPDATE "Order"
      SET status = 'PROVISIONING', lockedAt = now(), lockedBy = $1
      FROM locked
      WHERE "Order".id = locked.id
      RETURNING "Order".*`,
      lockedBy,
    ),

  recoverStale: (minutes: number) =>
    prisma.$executeRaw`
      UPDATE "Order"
      SET status = 'PENDING', lockedAt = NULL, lockedBy = NULL
      WHERE status = 'PROVISIONING'
        AND lockedAt < now() - (${minutes} * interval '1 minute')
    `,

  updateMailboxStatus: (orderId: string, index: number, status: MailboxStatus) =>
    prisma.mailbox.update({
      where: { orderId_index: { orderId, index } },
      data: { status },
    }),
};

export type {
  Order,
  OrderWithRelations,
  Mailbox,
  AuditLog,
  OrderStatus,
  MailboxStatus,
};
