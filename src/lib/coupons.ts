import db from "./db";

export type CouponResult = {
  code: string;
  type: "percent" | "fixed";
  value: number;
  discountCents: number;
  description: string;
};

export function evaluateCoupon(
  code: string,
  subtotalCents: number
): { ok: true; coupon: CouponResult } | { ok: false; error: string } {
  const c = db
    .prepare("SELECT * FROM coupons WHERE UPPER(code) = UPPER(?)")
    .get(code.trim()) as
    | {
        id: number;
        code: string;
        type: "percent" | "fixed";
        value: number;
        min_subtotal_cents: number;
        starts_at: string | null;
        ends_at: string | null;
        usage_limit: number | null;
        used_count: number;
        is_active: number;
        description: string;
      }
    | undefined;

  if (!c || !c.is_active) return { ok: false, error: "This coupon code is not valid" };

  const now = Date.now();
  if (c.starts_at && new Date(c.starts_at.replace(" ", "T") + "Z").getTime() > now)
    return { ok: false, error: "This coupon is not active yet" };
  if (c.ends_at && new Date(c.ends_at.replace(" ", "T") + "Z").getTime() < now)
    return { ok: false, error: "This coupon has expired" };
  if (c.usage_limit != null && c.used_count >= c.usage_limit)
    return { ok: false, error: "This coupon has reached its usage limit" };
  if (subtotalCents < c.min_subtotal_cents)
    return {
      ok: false,
      error: `Minimum order of $${(c.min_subtotal_cents / 100).toFixed(0)} required for this code`,
    };

  let discount = 0;
  if (c.type === "percent") discount = Math.round((subtotalCents * c.value) / 100);
  else discount = Math.min(c.value, subtotalCents);

  return {
    ok: true,
    coupon: {
      code: c.code,
      type: c.type,
      value: c.value,
      discountCents: discount,
      description: c.description,
    },
  };
}
