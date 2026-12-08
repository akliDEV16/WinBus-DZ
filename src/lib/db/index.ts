import "server-only";
import { mkdirSync } from "node:fs";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";
import { ensureAdmin, ensureNetwork, seedDemoData } from "./seed";

export type Db = LibSQLDatabase<typeof schema>;

/**
 * Base de données :
 * - en local : fichier data/winbus.db (rien à installer)
 * - sur Vercel : base Turso (DATABASE_URL + DATABASE_AUTH_TOKEN)
 * - sur Vercel sans Turso : fichier temporaire /tmp (le site marche, mais les données repartent à zéro)
 */
function databaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (process.env.VERCEL) return "file:/tmp/winbus.db";
  mkdirSync("data", { recursive: true });
  return "file:data/winbus.db";
}

const DDL = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    status TEXT NOT NULL DEFAULT 'email_pending',
    refusal_reason TEXT,
    wants_driver INTEGER NOT NULL DEFAULT 0,
    assigned_line_id TEXT,
    home_stop_id TEXT,
    trust REAL NOT NULL DEFAULT 1,
    notify_email INTEGER NOT NULL DEFAULT 1,
    notify_push INTEGER NOT NULL DEFAULT 1,
    locale TEXT NOT NULL DEFAULT 'fr',
    demo INTEGER NOT NULL DEFAULT 0,
    consent_at INTEGER,
    created_at INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users (email)`,
  `CREATE TABLE IF NOT EXISTS sensors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    stop_id TEXT NOT NULL,
    token_hash TEXT NOT NULL,
    last_seen_at INTEGER,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS passages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sensor_id INTEGER NOT NULL,
    stop_id TEXT NOT NULL,
    line_id TEXT NOT NULL,
    direction INTEGER,
    bus_tag TEXT,
    observed_delay INTEGER,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS passages_stop_idx ON passages (stop_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    purpose TEXT NOT NULL,
    hash TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS codes_email_idx ON codes (email, purpose)`,
  `CREATE TABLE IF NOT EXISTS stops (
    id TEXT PRIMARY KEY,
    name_fr TEXT NOT NULL,
    name_en TEXT NOT NULL,
    name_ar TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS lines (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    stop_ids TEXT NOT NULL,
    headway_min INTEGER NOT NULL,
    speed_kmh REAL NOT NULL,
    first_departure INTEGER NOT NULL,
    last_departure INTEGER NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    line_id TEXT NOT NULL,
    stop_id TEXT,
    type TEXT NOT NULL,
    delay_minutes INTEGER,
    note TEXT,
    source TEXT NOT NULL DEFAULT 'app',
    geo_verified INTEGER NOT NULL DEFAULT 0,
    hidden INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS reports_line_idx ON reports (line_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS confirmations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    agree INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS confirm_unique_idx ON confirmations (report_id, user_id)`,
  `CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    line_id TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS favorites_unique_idx ON favorites (user_id, line_id)`,
  `CREATE TABLE IF NOT EXISTS live_buses (
    driver_id INTEGER PRIMARY KEY,
    line_id TEXT NOT NULL,
    direction INTEGER NOT NULL DEFAULT 0,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    speed_kmh REAL,
    accuracy REAL,
    crowded INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    line_ids TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    created_by INTEGER,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    link TEXT,
    read INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS notif_user_idx ON notifications (user_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS push_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    endpoint TEXT NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS push_endpoint_idx ON push_subscriptions (endpoint)`,
  `CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL DEFAULT 'question',
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    read INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    rating INTEGER NOT NULL,
    comment TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sent_alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS sent_alerts_key_idx ON sent_alerts (key)`,
];

const globalForDb = globalThis as unknown as { winbusDb?: Promise<Db>; winbusClient?: Client };

async function init(): Promise<Db> {
  const client =
    globalForDb.winbusClient ??
    createClient({ url: databaseUrl(), authToken: process.env.DATABASE_AUTH_TOKEN });
  globalForDb.winbusClient = client;
  await client.batch(DDL, "write");
  // Migrations douces pour une base créée par une version précédente
  for (const sql of ["ALTER TABLE users ADD COLUMN consent_at INTEGER"]) {
    try {
      await client.execute(sql);
    } catch {
      /* colonne déjà présente */
    }
  }
  const db = drizzle(client, { schema });
  await ensureAdmin(db);
  await ensureNetwork(db);
  if (process.env.DEMO_DATA !== "false") await seedDemoData(db);
  return db;
}

/** Renvoie la base, prête à l'emploi (tables créées, admin et données de démo en place). */
export function getDb(): Promise<Db> {
  if (!globalForDb.winbusDb) {
    globalForDb.winbusDb = init().catch((error) => {
      globalForDb.winbusDb = undefined;
      throw error;
    });
  }
  return globalForDb.winbusDb;
}

export { schema };
