import { cookies } from "next/headers";
import { httpAuth } from "./auth";

export const currentUser = async () => {
  const store = await cookies();
  const header = store.getAll().map((c) => `${c.name}=${c.value}`).join("; ");
  return httpAuth.verifySession(header);
};
