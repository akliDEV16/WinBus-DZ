import "server-only";
import { createHash, randomInt } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import type { Db } from "./db";
import { codes } from "./db/schema";

/**
 * Codes à 6 chiffres envoyés par e-mail.
 * - valables 10 minutes, 5 essais maximum
 * - jamais stockés en clair : seulement une empreinte SHA-256 + un « poivre » secret
 * - un nouveau code ne peut être demandé qu'après 60 secondes
 */
export type CodePurpose = "verify" | "reset" | "admin2fa";

const TTL = 10 * 60_000;
const MAX_ATTEMPTS = 5;
const RESEND_DELAY = 60_000;

function digest(email: string, purpose: CodePurpose, code: string) {
  const pepper = process.env.SESSION_SECRET || "qatra-dev-pepper";
  return createHash("sha256").update(`${pepper}:${email}:${purpose}:${code}`).digest("hex");
}

export async function canResend(db: Db, email: string, purpose: CodePurpose): Promise<number> {
  const last = await db.query.codes.findFirst({
    where: and(eq(codes.email, email), eq(codes.purpose, purpose)),
    orderBy: desc(codes.createdAt),
  });
  if (!last) return 0;
  const wait = last.createdAt + RESEND_DELAY - Date.now();
  return wait > 0 ? Math.ceil(wait / 1000) : 0;
}

export async function createCode(db: Db, email: string, purpose: CodePurpose): Promise<string> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.delete(codes).where(and(eq(codes.email, email), eq(codes.purpose, purpose)));
  await db.insert(codes).values({
    email,
    purpose,
    hash: digest(email, purpose, code),
    expiresAt: Date.now() + TTL,
    createdAt: Date.now(),
  });
  return code;
}

export type CodeCheck = "ok" | "invalid" | "expired" | "too_many";

export async function checkCode(db: Db, email: string, purpose: CodePurpose, code: string): Promise<CodeCheck> {
  const row = await db.query.codes.findFirst({
    where: and(eq(codes.email, email), eq(codes.purpose, purpose)),
    orderBy: desc(codes.createdAt),
  });
  if (!row) return "expired";
  if (row.expiresAt < Date.now()) return "expired";
  if (row.attempts >= MAX_ATTEMPTS) return "too_many";
  if (row.hash !== digest(email, purpose, code.trim())) {
    await db.update(codes).set({ attempts: row.attempts + 1 }).where(eq(codes.id, row.id));
    return row.attempts + 1 >= MAX_ATTEMPTS ? "too_many" : "invalid";
  }
  await db.delete(codes).where(eq(codes.id, row.id));
  return "ok";
}
