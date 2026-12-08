import { z } from "zod";
import { getDb } from "@/lib/db";
import { messages } from "@/lib/db/schema";
import { fail, ok, readJson } from "@/lib/api";
import { notifyAdmins } from "@/lib/notify";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(120),
  category: z.enum(["question", "bug", "suggestion", "other"]),
  subject: z.string().trim().min(2).max(120),
  body: z.string().trim().min(5).max(3000),
  website: z.string().max(0).optional(), // piège anti-robot (champ invisible)
});

/** Formulaire de contact : le message arrive dans la boîte de l'admin */
export async function POST(request: Request) {
  if (!rateLimit(`contact:${clientIp(request)}`, 4, 10 * 60_000)) return fail(429, "too_many_requests");
  const body = await readJson(request, schema);
  if (!body) return fail(400, "invalid_input");
  const db = await getDb();
  await db.insert(messages).values({ name: body.name, email: body.email, category: body.category, subject: body.subject, body: body.body, createdAt: Date.now() });
  await notifyAdmins(db, "message", (t) => ({ title: t("notif.messageTitle"), body: t("notif.messageBody", { name: body.name, subject: body.subject }) }), { link: "/console/messages", email: true });
  return ok({ done: true });
}
