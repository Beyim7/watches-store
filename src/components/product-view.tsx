"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  ShoppingBag,
  Zap,
  Truck,
  RotateCcw,
  ShieldCheck,
  Minus,
  Plus,
  Check,
  Star,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatPrice, initials } from "@/lib/format";
import { Stars, Badge } from "@/components/ui";
import { ProductCard } from "@/components/product-card";
import { Reveal, Stagger, StaggerItem } from "@/components/motion";
import { useCart } from "@/components/cart";
import { useWishlist } from "@/components/wishlist";
import type { ProductDTO } from "@/lib/products";

type Review = {
  id: number;
  rating: number;
  title: string;
  body: string;
  isVerified: boolean;
  createdAt: string;
  author: string;
  avatarColor: string;
};

type GalleryImage = { url: string; transform: string; label: string };

const TABS = ["Description", "Specifications", "Reviews"] as const;
type Tab = (typeof TABS)[number];

export function ProductView({
  product,
  reviews,
  related,
  canReview,
  signedIn,
  categoryName,
  categorySlug,
}: {
  product: ProductDTO;
  reviews: Review[];
  related: ProductDTO[];
  canReview: boolean;
  signedIn: boolean;
  categoryName: string;
  categorySlug?: string;
}) {
  const router = useRouter();
  const { add } = useCart();
  const { has, toggle } = useWishlist();

  const gallery = useMemo<GalleryImage[]>(() => {
    const urls = product.images.length ? product.images : ["/products/p-01.jpg"];
    if (urls.length > 1) return urls.map((url) => ({ url, transform: "", label: "View" }));
    const url = urls[0]!;
    return [
      { url, transform: "scale(1)", label: "Full" },
      { url, transform: "scale(2.1)", label: "Dial" },
      { url, transform: "scale(3.2) translate(-6%, 8%)", label: "Detail" },
    ];
  }, [product.images]);

  const [activeImg, setActiveImg] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [color, setColor] = useState(product.colors[0]?.name);
  const [size, setSize] = useState(product.sizes[0]);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<Tab>("Description");
  const [added, setAdded] = useState(false);
  const viewerRef = useRef<HTMLDivElement>(null);

  const [reviewForm, setReviewForm] = useState({ rating: 5, title: "", body: "" });
  const [submitting, setSubmitting] = useState(false);

  const out = product.stock <= 0;
  const low = !out && product.stock <= product.lowStockThreshold;
  const saved = has(product.id);
  const current = gallery[activeImg] ?? gallery[0]!;

  const addToBag = (thenCheckout = false) => {
    if (out) return;
    add(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        priceCents: product.priceCents,
        compareAtCents: product.compareAtCents,
        image: product.images[0] ?? "/products/p-01.jpg",
        stock: product.stock,
        color,
        size,
      },
      qty
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
    if (thenCheckout) router.push("/checkout");
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/products/${product.slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, ...reviewForm }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit review");
      toast.success("Thank you — your review has been published.");
      setReviewForm({ rating: 5, title: "", body: "" });
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const onMouseMove = (e: React.MouseEvent) => {
    const rect = viewerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setZoom({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const avgRating = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : product.rating;

  return (
    <div className="container-x pt-6 sm:pt-8">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted" aria-label="Breadcrumb">
        <Link href="/" className="transition hover:text-gold">Home</Link>
        <ChevronRight size={12} />
        <Link href="/shop" className="transition hover:text-gold">Shop</Link>
        {categorySlug && (
          <>
            <ChevronRight size={12} />
            <Link href={`/shop?category=${categorySlug}`} className="transition hover:text-gold">
              {categoryName}
            </Link>
          </>
        )}
        <ChevronRight size={12} />
        <span className="text-fg">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-14">
        {/* ============ GALLERY ============ */}
        <div className="flex flex-col-reverse gap-4 sm:flex-row-reverse sm:gap-5">
          {/* Thumbs */}
          <div className="flex gap-3 sm:w-20 sm:flex-col">
            {gallery.map((g, i) => (
              <button
                key={i}
                onClick={() => setActiveImg(i)}
                aria-label={`View image ${i + 1}`}
                className={cn(
                  "relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl border-2 transition sm:w-full",
                  i === activeImg ? "border-gold" : "border-transparent hover:border-line"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={g.url}
                  alt=""
                  className="h-full w-full object-cover"
                  style={{ transform: g.transform, transformOrigin: "center" }}
                />
              </button>
            ))}
          </div>

          {/* Main viewer */}
          <div
            ref={viewerRef}
            onMouseMove={onMouseMove}
            onMouseLeave={() => setZoom(null)}
            className="relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-2xl bg-elev"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.url}
              alt={`${product.brand} ${product.name}`}
              className="h-full w-full object-cover transition-transform duration-300"
              style={{ transform: current.transform, transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : "center" }}
            />
            {zoom && (
              <div
                className="pointer-events-none absolute inset-0 hidden lg:block"
                style={{
                  backgroundImage: `url(${current.url})`,
                  backgroundSize: "200%",
                  backgroundPosition: `${zoom.x}% ${zoom.y}%`,
                  transform: current.transform !== "scale(1)" ? current.transform : undefined,
                }}
              />
            )}
            <div className="absolute left-4 top-4 flex flex-col gap-1.5">
              {product.isNew && <Badge tone="gold">New arrival</Badge>}
              {product.discountPercent > 0 && <Badge tone="dark">−{product.discountPercent}%</Badge>}
              {product.isBest && <Badge tone="default">Best seller</Badge>}
            </div>
            <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-bg/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted opacity-0 backdrop-blur transition group-hover:opacity-100 lg:opacity-70">
              Hover to zoom
            </span>
          </div>
        </div>

        {/* ============ INFO ============ */}
        <div className="lg:pt-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-gold">
            {product.brand}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            <a href="#reviews" className="flex items-center gap-1.5">
              <Stars rating={avgRating} size={14} />
              <span className="font-medium">{avgRating.toFixed(1)}</span>
              <span className="text-muted underline-offset-2 hover:text-gold">({product.reviewCount} reviews)</span>
            </a>
            <span className="text-line">|</span>
            <span className="text-muted">{product.soldCount} sold</span>
            <span className="text-line">|</span>
            <span className="capitalize text-muted">{product.gender}'s · {product.watchType}</span>
          </div>

          {/* Price */}
          <div className="mt-6 flex flex-wrap items-baseline gap-3 rounded-xl bg-elev px-5 py-4">
            <span className="text-3xl font-semibold">{formatPrice(product.priceCents)}</span>
            {product.compareAtCents && product.compareAtCents > product.priceCents && (
              <>
                <span className="text-lg text-muted line-through">{formatPrice(product.compareAtCents)}</span>
                <span className="rounded-full bg-gold px-2.5 py-1 text-xs font-bold text-white">
                  Save {formatPrice(product.compareAtCents - product.priceCents)}
                </span>
              </>
            )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-muted sm:text-[15px]">
            {product.description}
          </p>

          {/* Stock */}
          <p className={cn(
            "mt-5 text-sm font-semibold",
            out ? "text-red-500" : low ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"
          )}>
            {out ? "● Out of stock — notify me soon" : low ? `● Only ${product.stock} left in stock` : `● In stock — ${product.stock} available`}
          </p>

          {/* Colors */}
          {product.colors.length > 0 && (
            <div className="mt-5">
              <p className="field-label">
                Color{color ? ` — ${color}` : ""}
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => setColor(c.name)}
                    aria-label={c.name}
                    title={c.name}
                    className={cn(
                      "h-8 w-8 rounded-full border-2 transition hover:scale-110",
                      color === c.name ? "border-gold ring-2 ring-gold/30 scale-110" : "border-line"
                    )}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Sizes */}
          {product.sizes.length > 0 && (
            <div className="mt-5">
              <p className="field-label">Case size{size ? ` — ${size}` : ""}</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    className={cn(
                      "rounded-full border px-4 py-2 text-sm font-semibold transition",
                      size === s
                        ? "border-gold bg-gold text-white"
                        : "border-line text-muted hover:border-gold hover:text-gold"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full border border-line">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-4 py-3.5 text-muted transition hover:text-fg"
                aria-label="Decrease quantity"
              >
                <Minus size={15} />
              </button>
              <span className="w-8 text-center text-sm font-bold">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(20, Math.min(product.stock || 20, q + 1)))}
                className="px-4 py-3.5 text-muted transition hover:text-fg"
                aria-label="Increase quantity"
              >
                <Plus size={15} />
              </button>
            </div>

            <button
              onClick={() => addToBag(false)}
              disabled={out}
              className={cn("btn-gold flex-1 px-8 py-3.5", added && "bg-emerald-600 hover:bg-emerald-700")}
            >
              {added ? <><Check size={16} /> Added</> : <><ShoppingBag size={16} /> Add to bag</>}
            </button>

            <button
              onClick={() => addToBag(true)}
              disabled={out}
              className="btn-dark px-8 py-3.5"
            >
              <Zap size={16} /> Buy now
            </button>

            <button
              onClick={() => toggle(product.id, product.name)}
              aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
              className={cn(
                "flex h-[50px] w-[50px] items-center justify-center rounded-full border transition hover:scale-105",
                saved ? "border-gold bg-gold-soft text-gold dark:bg-gold/10" : "border-line text-muted hover:border-gold hover:text-gold"
              )}
            >
              <Heart size={18} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>

          {/* Trust row */}
          <div className="mt-7 grid grid-cols-3 gap-3 border-y border-line py-4 text-center">
            {[
              { icon: Truck, label: "Free shipping", sub: "orders $500+" },
              { icon: RotateCcw, label: "30-day returns", sub: "no questions" },
              { icon: ShieldCheck, label: "5-year warranty", sub: "international" },
            ].map((t) => (
              <div key={t.label} className="flex flex-col items-center gap-1">
                <t.icon size={17} className="text-gold" />
                <span className="text-[11px] font-semibold">{t.label}</span>
                <span className="text-[10px] text-muted">{t.sub}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ============ TABS ============ */}
      <div className="mt-16">
        <div className="flex gap-1 border-b border-line" role="tablist">
          {TABS.map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                "relative px-5 py-3.5 text-sm font-semibold transition",
                tab === t ? "text-gold" : "text-muted hover:text-fg"
              )}
            >
              {t}
              {t === "Reviews" && <span className="ml-1.5 text-xs opacity-70">({product.reviewCount})</span>}
              {tab === t && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-gold" />}
            </button>
          ))}
        </div>

        <div className="py-8">
          {tab === "Description" && (
            <div className="max-w-3xl">
              <p className="text-[15px] leading-relaxed text-muted">{product.description}</p>
              <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
                {product.specs.slice(0, 6).map((s) => (
                  <li key={s.key} className="flex items-start gap-2.5 text-sm">
                    <Check size={15} className="mt-0.5 shrink-0 text-gold" />
                    <span>
                      <strong className="font-semibold text-fg">{s.key}:</strong>{" "}
                      <span className="text-muted">{s.value}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {tab === "Specifications" && (
            <div className="max-w-2xl overflow-hidden rounded-xl border border-line">
              {product.specs.map((s, i) => (
                <div
                  key={s.key}
                  className={cn("grid grid-cols-1 gap-1 px-5 py-3.5 text-sm sm:grid-cols-2", i % 2 === 0 ? "bg-elev" : "bg-bg")}
                >
                  <span className="font-semibold text-fg">{s.key}</span>
                  <span className="text-muted">{s.value}</span>
                </div>
              ))}
              {product.specs.length === 0 && <p className="px-5 py-6 text-sm text-muted">No specifications listed.</p>}
            </div>
          )}

          {tab === "Reviews" && (
            <div id="reviews" className="grid gap-10 lg:grid-cols-[1fr_360px]">
              {/* List */}
              <div className="space-y-5">
                {reviews.length === 0 && (
                  <p className="rounded-xl border border-dashed border-line px-5 py-8 text-center text-sm text-muted">
                    No reviews yet — be the first to share your experience.
                  </p>
                )}
                {reviews.map((r) => (
                  <article key={r.id} className="rounded-xl border border-line bg-card p-5">
                    <div className="flex items-start gap-3.5">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: r.avatarColor || "#b08d57" }}
                      >
                        {initials(r.author)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold">{r.author}</span>
                          {r.isVerified && (
                            <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                              <Check size={10} /> Verified purchase
                            </span>
                          )}
                          <span className="ml-auto text-xs text-muted">{r.createdAt}</span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <Stars rating={r.rating} size={13} />
                          <span className="text-sm font-semibold">{r.title}</span>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-muted">{r.body}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Write review */}
              <div className="h-fit rounded-xl border border-line bg-elev p-5">
                <h3 className="font-display text-lg font-semibold">Write a review</h3>
                {canReview ? (
                  <form onSubmit={submitReview} className="mt-4 space-y-3.5">
                    <div>
                      <p className="field-label">Your rating</p>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setReviewForm((f) => ({ ...f, rating: n }))}
                            aria-label={`${n} star${n > 1 ? "s" : ""}`}
                            className="transition hover:scale-110"
                          >
                            <Star
                              size={22}
                              className={n <= reviewForm.rating ? "text-gold" : "text-line"}
                              fill="currentColor"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      required
                      value={reviewForm.title}
                      onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                      placeholder="Review title"
                      maxLength={100}
                      className="input"
                    />
                    <textarea
                      required
                      value={reviewForm.body}
                      onChange={(e) => setReviewForm((f) => ({ ...f, body: e.target.value }))}
                      placeholder="What did you love about it? (10+ characters)"
                      rows={4}
                      minLength={10}
                      maxLength={2000}
                      className="input resize-none"
                    />
                    <button type="submit" disabled={submitting} className="btn-dark w-full">
                      {submitting && <LoaderCircle size={15} className="animate-spin" />}
                      Publish review
                    </button>
                  </form>
                ) : signedIn ? (
                  <p className="mt-3 text-sm text-muted">
                    You have already reviewed this timepiece. Thank you for sharing!
                  </p>
                ) : (
                  <div className="mt-3">
                    <p className="text-sm text-muted">Sign in to share your experience with this piece.</p>
                    <Link href={`/login?next=/product/${product.slug}`} className="btn-gold mt-4 w-full">
                      Sign in to review
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ============ RELATED ============ */}
      {related.length > 0 && (
        <section className="mt-8 border-t border-line pt-14">
          <Reveal className="mb-8 flex items-end justify-between">
            <div>
              <p className="eyebrow">Complete the set</p>
              <h2 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">You may also like</h2>
            </div>
            <Link href="/shop" className="text-sm font-semibold text-gold transition hover:text-gold-dark">
              View all →
            </Link>
          </Reveal>
          <Stagger className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {related.map((r) => (
              <StaggerItem key={r.id}>
                <ProductCard product={r} compact />
              </StaggerItem>
            ))}
          </Stagger>
        </section>
      )}
    </div>
  );
}
