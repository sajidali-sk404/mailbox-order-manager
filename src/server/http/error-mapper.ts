import { NextResponse } from "next/server";
import type { OrderStatus } from "@prisma/client";

type HttpError = Error & { code?: string; status?: number; details?: unknown };

type TransitionErr = HttpError & {
  from?: OrderStatus;
  to?: OrderStatus;
  orderId?: string;
};

export type ErrorBody = {
  error: { code: string; message: string; details?: unknown };
};

export const mapError = (err: unknown): { status: number; body: ErrorBody } => {
  const e = err as HttpError;

  if (e?.code === "INVALID_TRANSITION") {
    return {
      status: 409,
      body: {
        error: {
          code: "INVALID_TRANSITION",
          message: "Invalid order status transition",
          details: {
            from: (e as TransitionErr).from,
            to: (e as TransitionErr).to,
            orderId: (e as TransitionErr).orderId,
          },
        },
      },
    };
  }

  switch (e?.code) {
    case "UNAUTHENTICATED":
      return { status: 401, body: { error: { code: "UNAUTHENTICATED", message: "Unauthenticated" } } };
    case "FORBIDDEN":
      return { status: 403, body: { error: { code: "FORBIDDEN", message: "Forbidden" } } };
    case "NOT_FOUND":
      return { status: 404, body: { error: { code: "NOT_FOUND", message: e.message || "Not found" } } };
    case "VALIDATION_ERROR":
      return { status: 400, body: { error: { code: "VALIDATION_ERROR", message: e.message || "Validation error", details: e.details } } };
    default:
      return {
        status: 500,
        body: { error: { code: "INTERNAL", message: "Internal server error" } },
      };
  }
};

export const json = (
  body: unknown,
  status = 200,
  headers?: HeadersInit,
): NextResponse =>
  NextResponse.json(body, { status, headers });

export const validationError = (message: string, details?: unknown): HttpError => {
  const e = new Error(message) as HttpError;
  e.code = "VALIDATION_ERROR";
  e.status = 400;
  e.details = details;
  return e;
};
