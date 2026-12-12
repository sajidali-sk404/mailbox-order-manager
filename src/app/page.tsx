import { redirect } from "next/navigation";
import { currentUser } from "@/server/http/session";

export default async function Page() {
  const user = await currentUser();
  if (!user) redirect("/login");
  redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");
}
