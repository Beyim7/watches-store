import { notFound } from "next/navigation";
import db from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatPrice, formatDateTime } from "@/lib/format";
import { PrintButton } from "@/components/admin/print-button";

export const dynamic = "force-dynamic";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(Number(id)) as
    | Record<string, unknown>
    | undefined;
  if (!order) notFound();

  const items = db
    .prepare("SELECT * FROM order_items WHERE order_id = ?")
    .all(order.id) as Record<string, unknown>[];

  const settings = getSettings();

  return (
    <div className="mx-auto max-w-3xl bg-white px-8 py-10 text-black print:max-w-none print:px-0 print:py-0">
      {/* Toolbar (screen only) */}
      <div className="no-print mb-6 flex justify-between gap-3 print:hidden">
        <a href={`/admin/orders/${id}`} className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-600">
          ← Back to order
        </a>
        <PrintButton />
      </div>

      {/* Letterhead */}
      <header className="flex items-start justify-between border-b-2 border-black pb-6">
        <div>
          <p className="font-serif text-3xl font-bold tracking-[0.12em]">Waleed Watches</p>
          <p className="mt-1 text-xs text-stone-600">{settings.store_tagline || "Timeless Instruments"}</p>
          <p className="mt-3 text-xs leading-relaxed text-stone-600">
            {settings.store_address}
            <br />
            {settings.store_email} · {settings.store_phone}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold uppercase tracking-widest text-stone-500">Tax invoice</p>
          <p className="mt-1 font-mono text-lg font-bold">{String(order.order_number)}</p>
          <p className="mt-1 text-xs text-stone-600">{formatDateTime(String(order.created_at))}</p>
          <span
            className={`mt-2 inline-block rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
              order.status === "delivered"
                ? "border-emerald-600 text-emerald-700"
                : order.status === "cancelled" || order.status === "rejected"
                  ? "border-red-600 text-red-700"
                  : "border-amber-600 text-amber-700"
            }`}
          >
            {String(order.status)}
          </span>
        </div>
      </header>

      {/* Bill to */}
      <section className="mt-6 grid grid-cols-2 gap-6">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-stone-500">Billed to</p>
          <p className="mt-2 text-sm font-bold">{String(order.customer_name)}</p>
          <p className="text-xs leading-relaxed text-stone-600">
            {String(order.customer_email)}
            <br />
            {String(order.customer_phone)}
          </p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-stone-500">Ship to</p>
          <p className="mt-2 text-xs leading-relaxed text-stone-600">
            {String(order.address_line1)}
            {order.address_line2 ? `, ${String(order.address_line2)}` : ""}
            <br />
            {String(order.city)}
            {order.postal_code ? ` ${String(order.postal_code)}` : ""}, {String(order.country)}
          </p>
        </div>
      </section>

      {/* Items */}
      <table className="mt-8 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b-2 border-black text-left text-[10px] font-bold uppercase tracking-widest">
            <th className="py-2">Item</th>
            <th className="py-2 text-center">Qty</th>
            <th className="py-2 text-right">Unit</th>
            <th className="py-2 text-right">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i, idx) => (
            <tr key={idx} className="border-b border-stone-200">
              <td className="py-3">
                <span className="font-semibold">{String(i.product_name)}</span>
                {Boolean(i.brand) && <span className="ml-1 text-xs text-stone-500">({String(i.brand)})</span>}
                {Boolean(i.color || i.size) && (
                  <span className="block text-[11px] text-stone-500">
                    {[i.color, i.size].filter(Boolean).map(String).join(" · ")}
                  </span>
                )}
              </td>
              <td className="py-3 text-center">{Number(i.quantity)}</td>
              <td className="py-3 text-right">{formatPrice(Number(i.unit_price_cents))}</td>
              <td className="py-3 text-right font-semibold">{formatPrice(Number(i.subtotal_cents))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="mt-6 ml-auto w-64 text-sm">
        <div className="flex justify-between py-1.5">
          <span className="text-stone-600">Subtotal</span>
          <span>{formatPrice(Number(order.subtotal_cents))}</span>
        </div>
        {Number(order.discount_cents) > 0 && (
          <div className="flex justify-between py-1.5">
            <span className="text-stone-600">
              Discount {order.coupon_code ? `(${String(order.coupon_code)})` : ""}
            </span>
            <span>−{formatPrice(Number(order.discount_cents))}</span>
          </div>
        )}
        <div className="flex justify-between py-1.5">
          <span className="text-stone-600">Shipping</span>
          <span>{Number(order.shipping_cents) === 0 ? "Free" : formatPrice(Number(order.shipping_cents))}</span>
        </div>
        <div className="flex justify-between py-1.5">
          <span className="text-stone-600">Tax</span>
          <span>{formatPrice(Number(order.tax_cents))}</span>
        </div>
        <div className="mt-2 flex justify-between border-t-2 border-black pt-2.5 text-base font-bold">
          <span>Total</span>
          <span>{formatPrice(Number(order.total_cents))}</span>
        </div>
        <p className="mt-2 text-right text-[11px] text-stone-500">
          Payment: {order.payment_method === "cod" ? "Cash on delivery" : "Bank transfer"} ·{" "}
          {String(order.payment_status)}
        </p>
      </div>

      {/* Footer */}
      <footer className="mt-12 border-t border-stone-300 pt-5 text-center text-[11px] leading-relaxed text-stone-500">
        <p className="font-bold uppercase tracking-widest text-stone-700">Thank you for your purchase</p>
        <p className="mt-1.5">
          This invoice was generated by {settings.store_name || "Waleed Watches"} · Questions?{" "}
          {settings.store_email}
        </p>
        <p className="mt-1">Five-year international warranty · 30-day returns · Certified authenticity</p>
      </footer>
    </div>
  );
}
