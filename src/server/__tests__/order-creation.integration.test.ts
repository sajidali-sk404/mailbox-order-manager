import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { orderService } from "@/server/services/order.service";

const prisma = new PrismaClient();
const TEST_EMAIL = `integ-${Date.now()}@example.com`;
let dbAvailable = false;
let userId = "";

async function seedUser() {
  const u = await prisma.user.create({
    data: { email: TEST_EMAIL, passwordHash: "hash", role: "CUSTOMER" },
  });
  userId = u.id;
}

describe("order creation (integration, real DB)", () => {
  beforeAll(async () => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbAvailable = true;
      await seedUser();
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

  it("creates an order and returns the same order for a duplicate idempotency key", async () => {
    if (!dbAvailable) return;
    const key = `idem-${Date.now()}`;
    const first = await orderService.createOrder({
      userId,
      domain: "acme.com",
      provider: "google",
      mailboxCount: 5,
      idempotencyKey: key,
    });
    if (!first) throw new Error("expected created order");
    expect(first.id).toBeDefined();
    expect(first.status).toBe("PENDING");
    expect(first.mailboxes.length).toBe(5);

    const second = await orderService.createOrder({
      userId,
      domain: "acme.com",
      provider: "google",
      mailboxCount: 5,
      idempotencyKey: key,
    });
    if (!second) throw new Error("expected duplicate order");
    expect(second.id).toBe(first.id);

    const orders = await prisma.order.findMany({
      where: { userId, idempotencyKey: key },
    });
    expect(orders.length).toBe(1);

    const logs = await prisma.auditLog.findMany({
      where: { orderId: first.id },
    });
    expect(logs.some((l) => l.toStatus === "PENDING" && l.fromStatus === null)).toBe(true);
  });
});
