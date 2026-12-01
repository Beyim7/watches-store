import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, PackageSearch, ArrowRight, Home, Banknote } from "lucide-react";
import db from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatPrice } from "@/lib/format";
import { Reveal } from "@/components/motion";
import { Badge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function CheckoutSuccessPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  const order = db
    .prepare(
      `SELECT id, order_number, status, payment_method, payment_status, customer_name, customer_email,
              address_line1, address_line2, city, postal_code, country,
              subtotal_cents, discount_cents, shipping_cents, tax_cents, total_cents, coupon_code,
              notes, created_at
         FROM orders WHERE UPPER(order_number) = UPPER(?)`
    )
    .get(orderNumber) as Record<string, unknown> | undefined;

  if (!order) notFound();

  const items = db
    .prepare(
      "SELECT product_name, product_image, quantity, unit_price_cents, subtotal_cents, color, size FROM order_items WHERE order_id = ?"
    )
    .all(order.id) as Record<string, unknown>[];

  const settings = getSettings();

  return (
    <div className="container-x max-w-3xl py-14 sm:py-20">
      <Reveal className="text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gold text-white shadow-soft">
          <Check size={36} strokeWidth={3} />
        </div>
        <p className="eyebrow mt-6">Order confirmed</p>
        <h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">
          Thank you, {String(order.customer_name).split(" ")[0]}
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
          Your order <strong className="font-mono font-bold text-fg">{String(order.order_number)}</strong> has been
          received. A confirmation has been sent to <strong className="text-fg">{String(order.customer_email)}</strong>.
          Our concierge will confirm it shortly.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2.5">
          <Badge tone="gold">Total {formatPrice(Number(order.total_cents))}</Badge>
          <Badge tone={order.payment_method === "cod" ? "info" : "warning"}>
            {order.payment_method === "cod" ? "Cash on delivery" : "Bank transfer"}
          </Badge>
          <Badge tone="success">Status: {String(order.status)}</Badge>
        </div>
      </Reveal>

      {order.payment_method === "bank_transfer" && (
        <Reveal delay={0.1}>
          <div className="mt-8 rounded-2xl border border-dashed border-gold/60 bg-gold-soft p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-gold-dark dark:text-gold">
              <Banknote size={16} /> Complete your bank transfer
            </h2>
            <pre className="mt-3 whitespace-pre-wrap font-mono text-xs leading-relaxed text-muted">
              {settings.bank_details}
            </pre>
            <p className="mt-3 text-xs text-muted">
              Include <strong className="font-mono">{String(order.order_number)}</strong> as the payment reference.
              We ship as soon as the transfer is received.
            </p>
          </div>
        </Reveal>
      )}

      {/* Order summary */}
      <Reveal delay={0.12}>
        <div className="mt-8 rounded-2xl border border-line bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Order summary</h2>
            <span className="font-mono text-sm font-bold text-gold">{String(order.order_number)}</span>
          </div>

          <ul className="mt-5 space-y-3.5">
            {items.map((i, idx) => (
              <li key={idx} className="flex items-center gap-3.5">
                <span className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-elev">
                  {i.product_image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={String(i.product_image)} alt="" className="h-full w-full object-cover" />
                  ) : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{String(i.product_name)}</span>
                  <span className="text-xs text-muted">
                    Qty {Number(i.quantity)}
                    {[i.color, i.size].filter(Boolean).length ? ` · ${[i.color, i.size].filter(Boolean).join(" · ")}` : ""}
                  </span>
                </span>
                <span className="text-sm font-semibold">{formatPrice(Number(i.subtotal_cents))}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 space-y-1.5 border-t border-line pt-4 text-sm">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span>{formatPrice(Number(order.subtotal_cents))}</span>
            </div>
            {Number(order.discount_cents) > 0 && (
              <div className="flex justify-between text-gold">
                <span>Discount {order.coupon_code ? `(${String(order.coupon_code)})` : ""}</span>
                <span>−{formatPrice(Number(order.discount_cents))}</span>
              </div>
            )}
            <div className="flex justify-between text-muted">
              <span>Shipping</span>
              <span>{Number(order.shipping_cents) === 0 ? "Free" : formatPrice(Number(order.shipping_cents))}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Tax</span>
              <span>{formatPrice(Number(order.tax_cents))}</span>
            </div>
            <div className="flex justify-between border-t border-line pt-2.5 text-base font-bold">
              <span>Total</span>
              <span>{formatPrice(Number(order.total_cents))}</span>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-elev p-4 text-sm text-muted">
            <p className="font-semibold text-fg">Delivering to</p>
            <p className="mt-1">
              {String(order.address_line1)}
              {order.address_line2 ? `, ${String(order.address_line2)}` : ""}, {String(order.city)}
              {order.postal_code ? ` ${String(order.postal_code)}` : ""}, {String(order.country)}
            </p>
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.18}>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href={`/track?number=${encodeURIComponent(String(order.order_number))}`} className="btn-gold px-7 py-3.5">
            <PackageSearch size={16} /> Track this order
          </Link>
          <Link href="/shop" className="btn-ghost px-7 py-3.5">
            <Home size={15} /> Continue shopping <ArrowRight size={15} />
          </Link>
          <Link href="/account/orders" className="btn-ghost px-7 py-3.5">
            View order history
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
