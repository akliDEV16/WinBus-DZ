import { getSessionUser, publicUser } from "@/lib/auth";
import { fail, ok } from "@/lib/api";

/** Utilisateur connecté (sans données sensibles) */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return fail(401, "unauthorized");
  return ok({ user: publicUser(user) });
}
