import { NextRequest } from "next/server";
import { err, json } from "@/lib/http";
import { evaluateCoupon } from "@/lib/coupons";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body");
  }

  const code = typeof body === "object" && body && "code" in body ? String((body as { code: unknown }).code ?? "") : "";
  const subtotal =
    typeof body === "object" && body && "subtotalCents" in body
      ? Number((body as { subtotalCents: unknown }).subtotalCents)
      : NaN;

  if (!code.trim()) return err("Enter a coupon code");
  if (!Number.isFinite(subtotal) || subtotal < 0) return err("subtotalCents is required");

  const result = evaluateCoupon(code, subtotal);
  if (!result.ok) return err(result.error, 400);
  return json({ ok: true, coupon: result.coupon });
}
