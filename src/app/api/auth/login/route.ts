import { withHandler } from "@/server/http/handler";
import { json } from "@/server/http/error-mapper";
import { loginSchema } from "@/server/http/zod-schemas";
import { authService } from "@/server/services/auth.service";

export const POST = withHandler(async (req) => {
  const body = loginSchema.parse(await req.json());
  const user = await authService.authenticate(body.email, body.password);
  if (!user) {
    return json({ error: { code: "UNAUTHENTICATED", message: "Invalid credentials" } }, 401);
  }
  const token = await authService.signSession({
    userId: user.id,
    email: user.email,
    role: user.role,
  });
  const maxAge = 7 * 24 * 60 * 60;
  return json(
    { user: { id: user.id, email: user.email, role: user.role } },
    200,
    { "Set-Cookie": `mb_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}` },
  );
});
