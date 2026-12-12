import { withHandler, json } from "@/server/http/handler";

export const POST = withHandler(async () => {
  return json({ ok: true }, 200, {
    "Set-Cookie": `mb_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
  });
});
