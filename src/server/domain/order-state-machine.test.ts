import { describe, it, expect } from "vitest";
import {
  Status,
  canTransition,
  assertTransition,
  isFinal,
  InvalidTransitionError,
} from "@/server/domain/order-state-machine";

type OrderStatus = "PENDING" | "PROVISIONING" | "ACTIVE" | "FAILED";

describe("order state machine", () => {
  const valid: [OrderStatus, OrderStatus][] = [
    ["PENDING", "PROVISIONING"],
    ["PROVISIONING", "ACTIVE"],
    ["PROVISIONING", "FAILED"],
    ["FAILED", "PENDING"],
  ];

  const invalid: [OrderStatus, OrderStatus][] = [
    ["PENDING", "ACTIVE"],
    ["PENDING", "FAILED"],
    ["ACTIVE", "PROVISIONING"],
    ["ACTIVE", "ACTIVE"],
    ["ACTIVE", "FAILED"],
    ["ACTIVE", "PENDING"],
    ["FAILED", "ACTIVE"],
    ["FAILED", "PROVISIONING"],
    ["FAILED", "FAILED"],
    ["PROVISIONING", "PENDING"],
    ["PROVISIONING", "PROVISIONING"],
  ];

  it("allows every valid transition", () => {
    for (const [from, to] of valid) {
      expect(canTransition(from, to)).toBe(true);
    }
  });

  it("rejects every invalid transition", () => {
    for (const [from, to] of invalid) {
      expect(canTransition(from, to)).toBe(false);
    }
  });

  it("assertTransition throws InvalidTransitionError for invalid transitions", () => {
    for (const [from, to] of invalid) {
      expect(() => assertTransition(from, to, "ord-1")).toThrow(
        InvalidTransitionError,
      );
      try {
        assertTransition(from, to, "ord-1");
        throw new Error("should have thrown");
      } catch (e) {
        expect(e).toBeInstanceOf(InvalidTransitionError);
        const err = e as InvalidTransitionError;
        expect(err.code).toBe("INVALID_TRANSITION");
        expect(err.from).toBe(from);
        expect(err.to).toBe(to);
        expect(err.orderId).toBe("ord-1");
      }
    }
  });

  it("assertTransition does not throw for valid transitions", () => {
    for (const [from, to] of valid) {
      expect(() => assertTransition(from, to)).not.toThrow();
    }
  });

  it("marks ACTIVE and FAILED as final", () => {
    expect(isFinal("ACTIVE")).toBe(true);
    expect(isFinal("FAILED")).toBe(true);
    expect(isFinal("PENDING")).toBe(false);
    expect(isFinal("PROVISIONING")).toBe(false);
  });

  it("exposes Status constants", () => {
    expect(Status.PENDING).toBe("PENDING");
    expect(Status.PROVISIONING).toBe("PROVISIONING");
    expect(Status.ACTIVE).toBe("ACTIVE");
    expect(Status.FAILED).toBe("FAILED");
  });
});
