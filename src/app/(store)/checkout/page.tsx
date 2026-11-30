import { getSession } from "@/lib/auth";
import { getSettings, getSettingNumber } from "@/lib/settings";
import db from "@/lib/db";
import { CheckoutClient } from "@/components/checkout-client";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [session, settings] = await Promise.all([getSession(), Promise.resolve(getSettings())]);

  let prefill: {
    name: string;
    email: string;
    phone: string;
    line1: string;
    line2: string;
    city: string;
    postalCode: string;
    country: string;
  } | null = null;

  if (session && session.role === "customer") {
    const userId = Number(session.sub);
    const user = db.prepare("SELECT name, email, phone FROM users WHERE id = ?").get(userId) as
      | { name: string; email: string; phone: string | null }
      | undefined;
    const address = db
      .prepare(
        "SELECT line1, line2, city, postal_code, country FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC LIMIT 1"
      )
      .get(userId) as
      | { line1: string; line2: string | null; city: string; postal_code: string | null; country: string }
      | undefined;

    if (user) {
      prefill = {
        name: user.name,
        email: user.email,
        phone: user.phone ?? "",
        line1: address?.line1 ?? "",
        line2: address?.line2 ?? "",
        city: address?.city ?? "",
        postalCode: address?.postal_code ?? "",
        country: address?.country ?? "Pakistan",
      };
    }
  }

  return (
    <CheckoutClient
      prefill={prefill}
      payment={{
        cod: settings.cod_enabled !== "0",
        bank: settings.bank_enabled !== "0",
        bankDetails: settings.bank_details ?? "",
      }}
      shipping={{
        flatCents: getSettingNumber("shipping_flat_cents", 1500),
        freeOverCents: getSettingNumber("free_shipping_threshold_cents", 50000),
        taxRatePercent: getSettingNumber("tax_rate_percent", 5),
      }}
      signedIn={!!session && session.role === "customer"}
    />
  );
}
