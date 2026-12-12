import { cookies } from "next/headers";
import { httpAuth } from "@/server/http/auth";
import { mapError, json } from "@/server/http/error-mapper";

export const getRequestSession = async () => {
  const cookieStore = await cookies();
  const all = cookieStore.getAll();
  const header = all.map((c) => `${c.name}=${c.value}`).join("; ");
  return httpAuth.verifySession(header);
};

export const withHandler = (fn: (req: Request, context?: any) => Promise<Response>) => {
  return async (req: Request, context?: any): Promise<Response> => {
    try {
      return await fn(req, context);
    } catch (err) {
      const { status, body } = mapError(err);
      return json(body, status);
    }
  };
};

export const requireAuth = async () => {
  const session = await getRequestSession();
  if (!session) {
    const err = new Error("UNAUTHENTICATED") as Error & { code: string; status: number };
    err.code = "UNAUTHENTICATED";
    err.status = 401;
    throw err;
  }
  return session;
};

export const requireRole = async (allowed: string[]) => {
  const session = await requireAuth();
  httpAuth.requireRole(session, allowed);
  return session;
};

export { json };
