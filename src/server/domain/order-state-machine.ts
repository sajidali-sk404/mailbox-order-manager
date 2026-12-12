export type OrderStatus = "PENDING" | "PROVISIONING" | "ACTIVE" | "FAILED";

export const Status = {
  PENDING: "PENDING" as OrderStatus,
  PROVISIONING: "PROVISIONING" as OrderStatus,
  ACTIVE: "ACTIVE" as OrderStatus,
  FAILED: "FAILED" as OrderStatus,
} as const;

type TransitionMap = Record<OrderStatus, OrderStatus[]>;

const ALLOWED: TransitionMap = {
  [Status.PENDING]: [Status.PROVISIONING],
  [Status.PROVISIONING]: [Status.ACTIVE, Status.FAILED],
  [Status.FAILED]: [Status.PENDING],
  [Status.ACTIVE]: [],
};

export const isFinal = (status: OrderStatus): boolean =>
  status === Status.ACTIVE || status === Status.FAILED;

export const canTransition = (from: OrderStatus, to: OrderStatus): boolean =>
  ALLOWED[from]?.includes(to) ?? false;

export class InvalidTransitionError extends Error {
  readonly orderId?: string;
  readonly from: OrderStatus;
  readonly to: OrderStatus;
  readonly code = "INVALID_TRANSITION";

  constructor({ from, to, orderId }: { from: OrderStatus; to: OrderStatus; orderId?: string }) {
    super(`Invalid transition ${from} -> ${to}${orderId ? ` for order ${orderId}` : ""}`);
    this.name = "InvalidTransitionError";
    this.from = from;
    this.to = to;
    this.orderId = orderId;
  }
}

export const assertTransition = (
  from: OrderStatus,
  to: OrderStatus,
  orderId?: string,
): void => {
  if (!canTransition(from, to)) {
    throw new InvalidTransitionError({ from, to, orderId });
  }
};
