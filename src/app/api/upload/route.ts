import { NextRequest } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { getAdminSession } from "@/lib/auth";
import { err, json } from "@/lib/http";
import { randomToken } from "@/lib/utils";
import { resolveDataDir } from "@/lib/storage";

export const dynamic = "force-dynamic";

const ALLOWED = new Map<string, string>([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
  ["image/gif", ".gif"],
  ["image/svg+xml", ".svg"],
]);

const MAX_BYTES = 8 * 1024 * 1024;

/** Accepts multipart form-data with one or more image files. */
export async function POST(req: NextRequest) {
  if (!(await getAdminSession())) return err("Admin session required", 401);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return err("Expected multipart form data");
  }

  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (!files.length) return err("No files received", 400);

  const uploadDir = path.join(resolveDataDir(), "uploads");
  fs.mkdirSync(uploadDir, { recursive: true });

  const urls: string[] = [];
  for (const file of files) {
    const ext = ALLOWED.get(file.type);
    if (!ext) return err(`Unsupported file type: ${file.type || "unknown"}`, 415);
    if (file.size > MAX_BYTES) return err(`"${file.name}" exceeds the 8 MB limit`, 413);

    const buf = Buffer.from(await file.arrayBuffer());
    const name = `${Date.now()}-${randomToken(8)}${ext}`;
    fs.writeFileSync(path.join(uploadDir, name), buf);
    urls.push(`/api/uploads/${name}`);
  }

  return json({ ok: true, urls }, { status: 201 });
}
