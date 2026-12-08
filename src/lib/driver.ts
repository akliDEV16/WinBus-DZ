import "server-only";
import { requireUser, type SessionUser } from "./auth";

type DriverCheck = { ok: true; user: SessionUser } | { ok: false; error: "unauthorized" | "not_driver"; status: number };

/** Chauffeur validé par l'administrateur */
export async function requireDriver(): Promise<DriverCheck> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "unauthorized", status: 401 };
  if (user.role !== "driver") return { ok: false, error: "not_driver", status: 403 };
  return { ok: true, user };
}
