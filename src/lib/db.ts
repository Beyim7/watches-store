import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { SCHEMA_SQL } from "./schema";
import { runSeed } from "./seed";
import { resolveDataDir } from "./storage";

export type DB = InstanceType<typeof Database>;

const globalForDb = globalThis as unknown as { __wsDb?: DB };

function createDb(): DB {
  const dir = resolveDataDir();
  fs.mkdirSync(dir, { recursive: true });
  const db = new Database(path.join(dir, "store.db"));
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA_SQL);
  const row = db.prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number };
  if (row.c === 0) runSeed(db);
  return db;
}

const db = globalForDb.__wsDb ?? createDb();
globalForDb.__wsDb = db;

export default db;
