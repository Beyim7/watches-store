import db from "./db";

const cache = new Map<string, { value: Record<string, string>; at: number }>();
const TTL = 3000;

export function getSettings(): Record<string, string> {
  const now = Date.now();
  const hit = cache.get("all");
  if (hit && now - hit.at < TTL) return hit.value;
  const rows = db.prepare("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  const value: Record<string, string> = {};
  for (const r of rows) value[r.key] = r.value;
  cache.set("all", { value, at: now });
  return value;
}

export function getSetting(key: string, fallback = ""): string {
  return getSettings()[key] ?? fallback;
}

export function getSettingNumber(key: string, fallback: number): number {
  const raw = getSetting(key);
  const n = Number(raw);
  return Number.isFinite(n) && raw !== "" ? n : fallback;
}

export function setSettings(entries: Record<string, string>) {
  const stmt = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
  const tx = db.transaction(() => {
    for (const [k, v] of Object.entries(entries)) stmt.run(k, v);
  });
  tx();
  cache.delete("all");
}

export function clearSettingsCache() {
  cache.delete("all");
}
