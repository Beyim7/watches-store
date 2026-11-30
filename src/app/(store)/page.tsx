import Link from "next/link";
import { Truck, ShieldCheck, RotateCcw, Gem, ArrowRight, Quote, Ticket, Star } from "lucide-react";
import db from "@/lib/db";
import { getProducts, type ProductDTO } from "@/lib/products";
import { getSettings } from "@/lib/settings";
import { Reveal, Stagger, StaggerItem, Counter } from "@/components/motion";
import { ProductCard } from "@/components/product-card";
import { Stars, Badge } from "@/components/ui";
import { Countdown } from "@/components/countdown";
import { RecentlyViewed } from "@/components/recently-viewed";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

type Banner = { id: number; title: string; subtitle: string; image_url: string; link_url: string };
type Coupon = { id: number; code: string; type: string; value: number; description: string; ends_at: string | null };
type Testimonial = { id: number; name: string; role: string; quote: string; rating: number };

function parseDates(iso: string) {
  return iso.includes("T") ? iso : iso.replace(" ", "T") + "Z";
}

export default function HomePage() {
  const settings = getSettings();
  let sections: Record<string, boolean> = {};
  try {
    sections = settings.homepage_sections ? JSON.parse(settings.homepage_sections) : {};
  } catch {
    sections = {};
  }

  const best = getProducts({ flag: "best", limit: 8 }).items;
  const fresh = getProducts({ flag: "new", limit: 8 }).items;
  const featured = getProducts({ flag: "featured", limit: 8 }).items;
  const hero = featured[0] ?? best[0];

  const promos = db
    .prepare("SELECT id, title, subtitle, image_url, link_url FROM banners WHERE is_active = 1 AND position = 'promo' ORDER BY sort_order ASC LIMIT 2")
    .all() as Banner[];

  const coupons = db
    .prepare(
      `SELECT id, code, type, value, description, ends_at FROM coupons
        WHERE is_active = 1 AND (ends_at IS NULL OR ends_at >= datetime('now'))
          AND (starts_at IS NULL OR starts_at <= datetime('now'))
        ORDER BY value DESC LIMIT 3`
    )
    .all() as Coupon[];

  const testimonials = db
    .prepare("SELECT id, name, role, quote, rating FROM testimonials WHERE is_active = 1 ORDER BY sort_order ASC LIMIT 4")
    .all() as Testimonial[];

  const collectionSlugs = [
    { slug: "luxury", label: "Luxury", blurb: "Haute horlogerie, uncompromised" },
    { slug: "sports", label: "Sports & Divers", blurb: "Built for pressure" },
    { slug: "womens", label: "For Her", blurb: "Elegance in every second" },
  ];
  const collections = collectionSlugs.map((c) => {
    const row = db
      .prepare(
        `SELECT p.images FROM product_categories pc JOIN products p ON p.id = pc.product_id AND p.is_active = 1
          JOIN categories cat ON cat.id = pc.category_id
         WHERE cat.slug = ? ORDER BY p.is_featured DESC, p.rating DESC LIMIT 1`
      )
      .get(c.slug) as { images: string } | undefined;
    let image = "";
    try {
      image = row ? (JSON.parse(row.images) as string[])[0] ?? "" : "";
    } catch {
      image = "";
    }
    return { ...c, image };
  });

  const flash = coupons.find((c) => c.ends_at);

  const features = [
    {
      icon: Truck,
      title: "Complimentary shipping",
      body: `Free insured delivery worldwide on orders over ${formatPrice(Number(settings.free_shipping_threshold_cents || 50000))}.`,
    },
    {
      icon: ShieldCheck,
      title: "5-year warranty",
      body: "Every timepiece is covered internationally by our certified watchmakers.",
    },
    {
      icon: RotateCcw,
      title: "30-day returns",
      body: "Wear it, live with it, and return it within 30 days if it isn't love at first glance.",
    },
    {
      icon: Gem,
      title: "Certified authenticity",
      body: "Individually numbered, laser-etched and delivered with a certificate of provenance.",
    },
  ];

  return (
    <>
      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden bg-ink text-white dark:bg-black">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={hero?.images[0] ?? "/products/p-01.jpg"}
            alt=""
            className="h-full w-full object-cover object-[70%_center] opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-black/20 lg:to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
        </div>

        <div className="container-x relative flex min-h-[82vh] flex-col justify-center py-24 lg:min-h-[88vh]">
          <Reveal className="max-w-2xl">
            <p className="eyebrow text-gold-light">The Obsidian Reserve · 2026 Edition</p>
            <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.04] tracking-tight sm:text-6xl lg:text-7xl">
              Timeless
              <span className="block italic text-gold-light">by design.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-stone-300 sm:text-lg">
              Independent watchmaking for those who measure life in moments, not minutes.
              Hand-finished movements, certified movements, delivered to your door.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link href="/shop" className="btn-gold px-8 py-4 text-sm">
                Shop the collection <ArrowRight size={16} />
              </Link>
              <Link
                href="/shop?category=limited"
                className="btn border border-white/30 px-8 py-4 text-sm text-white transition hover:border-gold hover:text-gold active:scale-[0.98]"
              >
                Limited editions
              </Link>
            </div>

            <dl className="mt-14 grid max-w-lg grid-cols-3 gap-6 border-t border-white/15 pt-7">
              {[
                { value: 27, suffix: "+", label: "Years of craft" },
                { value: 52, suffix: "k+", label: "Collectors served" },
                { value: 4.9, suffix: "", label: "Average rating", decimals: 1 },
              ].map((s) => (
                <div key={s.label}>
                  <dd className="font-display text-3xl font-semibold text-white">
                    <Counter value={s.value} suffix={s.suffix} decimals={s.decimals ?? 0} />
                  </dd>
                  <dt className="mt-1 text-[11px] font-medium uppercase tracking-wider text-stone-400">
                    {s.label}
                  </dt>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <div className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 lg:flex">
          <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-white/50">
            Scroll
          </span>
          <span className="h-10 w-px animate-pulseSoft bg-gradient-to-b from-gold to-transparent" />
        </div>
      </section>

      {/* ============ BRAND MARQUEE ============ */}
      <section className="overflow-hidden border-b border-line bg-bg py-5" aria-label="Our brands">
        <div className="flex w-max animate-marquee gap-12 whitespace-nowrap">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex gap-12" aria-hidden={dup === 1}>
              {["NOCTURNE", "MERIDIAN", "CADENCE", "LUMIÈRE", "HALO", "ÉCLAT", "ORION", "TITAN", "AETHER"].map(
                (b) => (
                  <span
                    key={b + dup}
                    className="font-display text-lg font-medium tracking-[0.32em] text-muted/70 transition hover:text-gold"
                  >
                    {b}
                  </span>
                )
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ============ FEATURED COLLECTIONS ============ */}
      <section className="container-x py-20 sm:py-24">
        <Reveal className="mb-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow">Curated edits</p>
            <h2 className="mt-2.5 font-display text-3xl font-semibold sm:text-4xl">
              Featured collections
            </h2>
          </div>
          <Link
            href="/collections"
            className="group flex items-center gap-1.5 text-sm font-semibold text-fg transition hover:text-gold"
          >
            View all collections
            <ArrowRight size={15} className="transition group-hover:translate-x-1" />
          </Link>
        </Reveal>

        <Stagger className="grid gap-5 md:grid-cols-3">
          {collections.map((c, i) => (
            <StaggerItem key={c.slug}>
              <Link
                href={`/shop?category=${c.slug}`}
                className={`group relative block overflow-hidden rounded-2xl bg-ink ${i === 0 ? "md:row-span-1" : ""}`}
              >
                <div className="aspect-[4/5] w-full sm:aspect-[3/4] md:aspect-auto md:h-[480px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.image || "/products/p-01.jpg"}
                    alt={c.label}
                    className="h-full w-full object-cover opacity-85 transition-transform duration-700 ease-elegant group-hover:scale-105"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-gold-light">
                    {c.blurb}
                  </p>
                  <h3 className="mt-1.5 font-display text-2xl font-semibold text-white">{c.label}</h3>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/80 transition group-hover:text-gold-light">
                    Explore <ArrowRight size={13} className="transition group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ============ BEST SELLING ============ */}
      <ProductRail title="Best selling watches" eyebrow="Most coveted" products={best} href="/shop?flag=best" />

      {/* ============ NEW ARRIVALS ============ */}
      <div className="bg-elev py-20 sm:py-24">
        <ProductRail
          title="New arrivals"
          eyebrow="Just landed"
          products={fresh}
          href="/shop?flag=new"
          inner
        />
      </div>

      {/* ============ EXCLUSIVE OFFERS ============ */}
      {sections.offers !== false && (promos.length > 0 || coupons.length > 0) && (
        <section className="container-x py-20 sm:py-24">
          <Reveal className="mb-10 text-center">
            <p className="eyebrow">Members only</p>
            <h2 className="mt-2.5 font-display text-3xl font-semibold sm:text-4xl">
              Exclusive offers
            </h2>
          </Reveal>

          <div className="grid gap-5 lg:grid-cols-3">
            {promos.map((promo, i) => (
              <Reveal key={promo.id} delay={i * 0.08} className={i === 0 ? "lg:col-span-2" : ""}>
                <Link
                  href={promo.link_url || "/shop"}
                  className="group relative block h-full min-h-[260px] overflow-hidden rounded-2xl bg-ink"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={promo.image_url || "/products/p-03.jpg"}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-transparent" />
                  <div className="relative flex h-full flex-col justify-end p-7">
                    <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-gold-light">
                      Limited privilege
                    </p>
                    <h3 className="mt-2 max-w-md font-display text-2xl font-semibold text-white sm:text-3xl">
                      {promo.title}
                    </h3>
                    <p className="mt-2 max-w-md text-sm text-stone-300">{promo.subtitle}</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white transition group-hover:text-gold-light">
                      Claim now <ArrowRight size={14} />
                    </span>
                    {flash && i === 0 && (
                      <div className="mt-5">
                        <Countdown endsAt={parseDates(flash.ends_at!)} />
                      </div>
                    )}
                  </div>
                </Link>
              </Reveal>
            ))}

            <Reveal delay={0.16} className="flex flex-col gap-4">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="group relative flex flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-dashed border-gold/60 bg-gold-soft p-6 dark:border-gold/40"
                >
                  <div className="absolute -right-5 -top-5 rotate-12 opacity-10">
                    <Ticket size={80} className="text-gold" />
                  </div>
                  <div className="relative">
                    <Badge tone="gold">{c.type === "percent" ? `${c.value}% off` : `${formatPrice(c.value)} off`}</Badge>
                    <p className="mt-3 font-mono text-xl font-bold tracking-wider text-fg">{c.code}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{c.description}</p>
                  </div>
                  <p className="relative mt-4 text-[11px] font-semibold uppercase tracking-wider text-gold-dark dark:text-gold">
                    Apply at checkout →
                  </p>
                </div>
              ))}
            </Reveal>
          </div>
        </section>
      )}

      {/* ============ WHY CHOOSE US ============ */}
      {sections.whyUs !== false && (
      <section className="border-y border-line bg-elev py-20 sm:py-24">
        <div className="container-x">
          <Reveal className="mb-12 text-center">
            <p className="eyebrow">The AURELIA standard</p>
            <h2 className="mt-2.5 font-display text-3xl font-semibold sm:text-4xl">Why choose us</h2>
          </Reveal>
          <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <StaggerItem key={f.title}>
                <div className="group h-full rounded-2xl border border-line bg-card p-6 transition-all duration-500 ease-elegant hover:-translate-y-1.5 hover:border-gold/50 hover:shadow-soft">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gold-soft text-gold transition-colors group-hover:bg-gold group-hover:text-white dark:bg-gold/10">
                    <f.icon size={22} />
                  </div>
                  <h3 className="mt-5 font-display text-lg font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{f.body}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>
      )}

      {/* ============ TESTIMONIALS ============ */}
      {sections.testimonials !== false && testimonials.length > 0 && (
        <section className="container-x py-20 sm:py-24">
          <Reveal className="mb-10 text-center">
            <p className="eyebrow">Words from our collectors</p>
            <h2 className="mt-2.5 font-display text-3xl font-semibold sm:text-4xl">
              What they say
            </h2>
          </Reveal>
          <Stagger className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {testimonials.map((t) => (
              <StaggerItem key={t.id}>
                <figure className="flex h-full flex-col rounded-2xl border border-line bg-card p-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-soft">
                  <Quote size={22} className="text-gold" />
                  <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-muted">
                    “{t.quote}”
                  </blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: "#b08d57" }}
                    >
                      {t.name
                        .split(" ")
                        .map((w) => w[0])
                        .slice(0, 2)
                        .join("")}
                    </span>
                    <span>
                      <span className="block text-sm font-semibold">{t.name}</span>
                      <span className="block text-xs text-muted">{t.role}</span>
                    </span>
                    <span className="ml-auto flex gap-0.5">
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          size={12}
                          className={i < t.rating ? "text-gold" : "text-line"}
                          fill="currentColor"
                        />
                      ))}
                    </span>
                  </figcaption>
                </figure>
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}

      <RecentlyViewed />
    </>
  );
}

function ProductRail({
  title,
  eyebrow,
  products,
  href,
  inner = false,
}: {
  title: string;
  eyebrow: string;
  products: ProductDTO[];
  href: string;
  inner?: boolean;
}) {
  const body = (
    <>
      <Reveal className="mb-9 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="mt-2.5 font-display text-3xl font-semibold sm:text-4xl">{title}</h2>
        </div>
        <Link
          href={href}
          className="group flex items-center gap-1.5 text-sm font-semibold text-fg transition hover:text-gold"
        >
          View all
          <ArrowRight size={15} className="transition group-hover:translate-x-1" />
        </Link>
      </Reveal>
      <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
        {products.slice(0, 8).map((p, i) => (
          <Reveal key={p.id} delay={(i % 4) * 0.07} className={i >= 4 ? "hidden lg:block" : ""}>
            <ProductCard product={p} />
          </Reveal>
        ))}
      </div>
    </>
  );

  if (inner) return <div className="container-x">{body}</div>;
  return <section className="container-x py-20 sm:py-24">{body}</section>;
}
