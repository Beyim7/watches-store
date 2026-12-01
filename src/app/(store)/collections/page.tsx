import Link from "next/link";
import { ArrowRight } from "lucide-react";
import db from "@/lib/db";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";

export const dynamic = "force-dynamic";

export default function CollectionsPage() {
  const rows = db
    .prepare(
      `SELECT c.id, c.slug, c.name, c.description,
         (SELECT COUNT(*) FROM product_categories pc JOIN products p ON p.id = pc.product_id AND p.is_active = 1
           WHERE pc.category_id = c.id) AS product_count,
         (SELECT p.images FROM product_categories pc JOIN products p ON p.id = pc.product_id AND p.is_active = 1
           WHERE pc.category_id = c.id ORDER BY p.is_featured DESC, p.rating DESC LIMIT 1) AS sample_images,
         (SELECT MIN(p.price_cents) FROM product_categories pc JOIN products p ON p.id = pc.product_id AND p.is_active = 1
           WHERE pc.category_id = c.id) AS from_price
       FROM categories c WHERE c.is_active = 1 ORDER BY c.sort_order ASC`
    )
    .all() as {
    id: number;
    slug: string;
    name: string;
    description: string | null;
    product_count: number;
    sample_images: string | null;
    from_price: number | null;
  }[];

  const collections = rows.map((r) => {
    let image = "";
    try {
      image = r.sample_images ? (JSON.parse(r.sample_images) as string[])[0] ?? "" : "";
    } catch {
      image = "";
    }
    return { ...r, image };
  });

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink text-white dark:bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/products/p-01.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent" />
        <div className="container-x relative py-20 sm:py-28">
          <Reveal>
            <p className="eyebrow text-gold-light">Explore</p>
            <h1 className="mt-4 max-w-xl font-display text-4xl font-semibold sm:text-5xl lg:text-6xl">
              The collections
            </h1>
            <p className="mt-4 max-w-lg text-stone-300">
              Nine distinct edits — from haute horlogerie to tool watches — each curated by our
              buying team and restocked weekly.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Grid */}
      <section className="container-x py-16 sm:py-20">
        <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c) => (
            <StaggerItem key={c.id}>
              <Link
                href={`/shop?category=${c.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card transition-all duration-500 ease-elegant hover:-translate-y-1.5 hover:shadow-lift"
              >
                <div className="relative aspect-[16/11] overflow-hidden bg-elev">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.image || "/products/p-02.jpg"}
                    alt={c.name}
                    className="h-full w-full object-cover transition-transform duration-700 ease-elegant group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 transition group-hover:opacity-100" />
                  <span className="absolute right-4 top-4 rounded-full bg-bg/90 px-3 py-1 text-[11px] font-bold text-fg backdrop-blur">
                    {c.product_count} piece{c.product_count === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="font-display text-xl font-semibold transition group-hover:text-gold">
                    {c.name}
                  </h2>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{c.description}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-3.5 text-sm">
                    <span className="text-muted">
                      {c.from_price ? `From ${formatCheap(c.from_price)}` : "Coming soon"}
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-gold">
                      Explore <ArrowRight size={14} className="transition group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </section>
    </div>
  );
}

function formatCheap(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(
    cents / 100
  );
}
