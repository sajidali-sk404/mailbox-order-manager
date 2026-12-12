import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { orderRepository } from "@/server/repositories/order.repository";

const prisma = new PrismaClient();
const TEST_EMAIL = `concurrency-${Date.now()}@example.com`;
let dbAvailable = false;
let userId = "";
const ORDER_COUNT = 20;

describe("worker claim concurrency (integration, real DB)", () => {
  beforeAll(async () => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbAvailable = true;
      const u = await prisma.user.create({
        data: { email: TEST_EMAIL, passwordHash: "hash", role: "CUSTOMER" },
      });
      userId = u.id;
      await Promise.all(
        Array.from({ length: ORDER_COUNT }, (_, i) =>
          prisma.order.create({
            data: {
              userId,
              domain: `con${i}.com`,
              provider: "google",
              mailboxCount: 1,
              status: "PENDING",
            },
          }),
        ),
      );
    } catch {
      dbAvailable = false;
    }
  });

  afterAll(async () => {
    if (!dbAvailable) return;
    await prisma.auditLog.deleteMany({ where: { order: { userId } } });
    await prisma.mailbox.deleteMany({ where: { order: { userId } } });
    await prisma.order.deleteMany({ where: { userId } });
    await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("each order is claimed at most once by concurrent claimers", async () => {
    if (!dbAvailable) return;
    const WORKERS = 40;
    const claims = await Promise.all(
      Array.from({ length: WORKERS }, () =>
        orderRepository.claimPendingOrder("worker-test"),
      ),
    );
    const ids = claims.flatMap((r) =>
      (r as Array<{ id: string }>).map((r) => r.id),
    );

    const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(duplicates).toEqual([]);

    expect(new Set(ids).size).toBe(ORDER_COUNT);

    const remaining = await prisma.order.count({
      where: { userId, status: "PENDING" },
    });
    expect(remaining).toBe(0);
  });
});
