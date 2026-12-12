import { authService } from "@/server/services/auth.service";
import type { SessionPayload } from "@/server/services/auth.service";

const SESSION_COOKIE = "mb_session";

export const httpAuth = {
  getSession(cookieHeader: string | undefined): SessionPayload | null {
    if (!cookieHeader) return null;
    const token = cookieHeader
      .split("; ")
      .map((p) => p.split("="))
      .find(([k]) => k === SESSION_COOKIE)?.[1];
    if (!token) return null;
    // Fire-and-forget verify; callers await verifySession instead.
    return null;
  },

  async verifySession(cookieHeader: string | undefined): Promise<SessionPayload | null> {
    if (!cookieHeader) return null;
    const token = cookieHeader
      .split("; ")
      .map((p) => p.split("="))
      .find(([k]) => k === SESSION_COOKIE)?.[1];
    if (!token) return null;
    return authService.verifySession(token);
  },

  setSessionCookie(token: string): string {
    return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}`;
  },

  clearSessionCookie(): string {
    return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
  },

  requireRole(session: SessionPayload | null, allowed: string[]) {
    if (!session) {
      const err = new Error("UNAUTHENTICATED") as Error & { code: string; status: number };
      err.code = "UNAUTHENTICATED";
      err.status = 401;
      throw err;
    }
    if (!allowed.includes(session.role)) {
      const err = new Error("FORBIDDEN") as Error & { code: string; status: number };
      err.code = "FORBIDDEN";
      err.status = 403;
      throw err;
    }
    return session;
  },

  assertOwnership(session: SessionPayload | null, orderUserId: string) {
    if (!session) {
      const err = new Error("UNAUTHENTICATED") as Error & { code: string; status: number };
      err.code = "UNAUTHENTICATED";
      err.status = 401;
      throw err;
    }
    // A customer asking for someone else's order gets 404 (not 403) so ids don't leak.
    if (session.role !== "ADMIN" && session.userId !== orderUserId) {
      const err = new Error("NOT_FOUND") as Error & { code: string; status: number };
      err.code = "NOT_FOUND";
      err.status = 404;
      throw err;
    }
    return session;
  },
};

export type { SessionPayload };
