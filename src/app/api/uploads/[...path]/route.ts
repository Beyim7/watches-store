import { NextRequest } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { err } from "@/lib/http";
import { resolveDataDir } from "@/lib/storage";

export const dynamic = "force-dynamic";

const MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
};

export async function GET(_req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path: parts } = await ctx.params;
  const name = parts.join("/");
  if (!name || name.includes("..") || name.includes("/")) return err("Not found", 404);

  const uploadsRoot = path.join(resolveDataDir(), "uploads");
  const filePath = path.join(uploadsRoot, name);
  if (!filePath.startsWith(uploadsRoot)) return err("Not found", 404);

  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile()) return err("Not found", 404);
    const buf = fs.readFileSync(filePath);
    const ext = path.extname(name).toLowerCase();
    return new Response(buf, {
      headers: {
        "Content-Type": MIME[ext] ?? "application/octet-stream",
        "Content-Length": String(stat.size),
        "Cache-Control": "public, max-age=86400, immutable",
      },
    });
  } catch {
    return err("Not found", 404);
  }
}
