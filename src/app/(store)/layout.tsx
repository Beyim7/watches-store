import type { ReactNode } from "react";
import { getSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import db from "@/lib/db";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { WishlistProvider } from "@/components/wishlist";
import { WhatsAppButton } from "@/components/whatsapp";
import { PageFade } from "@/components/motion";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: ReactNode }) {
  const [session, settings] = await Promise.all([getSession(), Promise.resolve(getSettings())]);

  const categories = db
    .prepare(
      `SELECT c.id, c.slug, c.name,
         (SELECT COUNT(*) FROM product_categories pc JOIN products p ON p.id = pc.product_id AND p.is_active = 1
           WHERE pc.category_id = c.id) AS product_count
       FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order ASC`
    )
    .all() as { id: number; slug: string; name: string; product_count: number }[];

  const user = session
    ? { name: session.name, email: session.email, role: session.role }
    : null;

  return (
    <WishlistProvider enabled={!!session && session.role === "customer"}>
      <Navbar
        announcement={settings.announcement ?? ""}
        user={user}
        categories={categories.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          productCount: c.product_count,
        }))}
      />
      <PageFade>
        <main>{children}</main>
      </PageFade>
      <Footer settings={settings} />
      <WhatsAppButton number={settings.store_whatsapp} name={settings.store_name} />
    </WishlistProvider>
  );
}
