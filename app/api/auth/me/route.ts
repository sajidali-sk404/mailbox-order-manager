import { withHandler, requireAuth, json } from "@/server/http/handler";

export const GET = withHandler(async () => {
  const session = await requireAuth();
  return json({ user: { id: session.userId, email: session.email, role: session.role } });
});
