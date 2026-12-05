import fs from "node:fs";
import path from "node:path";

/**
 * Resolves a writable data directory.
 *
 * Locally this is `<cwd>/data` (git-ignored). On serverless hosts such as Vercel
 * the function filesystem is read-only, so we fall back to `/tmp` — each warm
 * instance then seeds its own copy of the demo database. Writes are scoped to
 * that instance; this keeps the site fully browsable in demo deployments.
 */
let cached: string | null = null;

export function resolveDataDir(): string {
  if (cached) return cached;
  const candidates = [path.join(process.cwd(), "data"), path.join("/tmp", "aurelia-data")];
  let lastError: unknown;
  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      const probe = path.join(dir, `.probe-${process.pid}`);
      fs.writeFileSync(probe, "ok");
      fs.rmSync(probe, { force: true });
      cached = dir;
      return dir;
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("No writable data directory available");
}
