"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X, Search, LayoutGrid, LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/format";
import { ProductCard } from "@/components/product-card";
import { Pagination, Stars, EmptyState, Badge } from "@/components/ui";
import { ProductCardSkeleton } from "@/components/motion";
import type { ProductDTO } from "@/lib/products";

type Filters = {
  q?: string;
  brand?: string;
  category?: string;
  gender?: string;
  type?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  minRating?: number;
  sort?: "newest" | "price_asc" | "price_desc" | "best" | "popular" | "rating";
  page?: number;
  limit?: number;
  flag?: "featured" | "new" | "best";
};

type Meta = {
  brands: string[];
  types: string[];
  colors: { name: string; hex: string }[];
  priceRange: { min: number; max: number };
  categories: { slug: string; name: string; count: number }[];
  flags: readonly { key: "featured" | "new" | "best"; label: string }[];
};

type Result = { items: ProductDTO[]; total: number; page: number; pages: number };

const SORT_OPTIONS: { value: Filters["sort"]; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "best", label: "Best selling" },
  { value: "popular", label: "Most popular" },
  { value: "rating", label: "Highest rated" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

function toQuery(f: Filters): string {
  const sp = new URLSearchParams();
  if (f.q) sp.set("q", f.q);
  if (f.brand) sp.set("brand", f.brand);
  if (f.category) sp.set("category", f.category);
  if (f.gender) sp.set("gender", f.gender);
  if (f.type) sp.set("type", f.type);
  if (f.color) sp.set("color", f.color);
  if (f.minPrice != null) sp.set("minPrice", String(f.minPrice));
  if (f.maxPrice != null) sp.set("maxPrice", String(f.maxPrice));
  if (f.inStock) sp.set("inStock", "1");
  if (f.minRating) sp.set("minRating", String(f.minRating));
  if (f.sort && f.sort !== "newest") sp.set("sort", f.sort);
  if (f.flag) sp.set("flag", f.flag);
  if (f.page && f.page > 1) sp.set("page", String(f.page));
  return sp.toString();
}

export function ShopClient({
  initial,
  meta,
  initialFilters,
}: {
  initial: Result;
  meta: Meta;
  initialFilters: Filters;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [result, setResult] = useState<Result>(initial);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchDraft, setSearchDraft] = useState(initialFilters.q ?? "");
  const [priceDraft, setPriceDraft] = useState({
    min: initialFilters.minPrice != null ? String(initialFilters.minPrice / 100) : "",
    max: initialFilters.maxPrice != null ? String(initialFilters.maxPrice / 100) : "",
  });
  const skipFirstFetch = useRef(true);
  const initialized = useRef(false);

  // Adopt URL changes (back/forward, direct link)
  useEffect(() => {
    const sp = searchParams;
    const next: Filters = {
      q: sp.get("q") ?? undefined,
      brand: sp.get("brand") ?? undefined,
      category: sp.get("category") ?? undefined,
      gender: sp.get("gender") ?? undefined,
      type: sp.get("type") ?? undefined,
      color: sp.get("color") ?? undefined,
      minPrice: sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined,
      maxPrice: sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined,
      inStock: sp.get("inStock") === "1",
      minRating: sp.get("minRating") ? Number(sp.get("minRating")) : undefined,
      sort: (sp.get("sort") as Filters["sort"]) || "newest",
      page: sp.get("page") ? Number(sp.get("page")) : 1,
      flag: (sp.get("flag") as Filters["flag"]) || undefined,
      limit: 12,
    };
    setSearchDraft(next.q ?? "");
    setPriceDraft({
      min: next.minPrice != null ? String(next.minPrice / 100) : "",
      max: next.maxPrice != null ? String(next.maxPrice / 100) : "",
    });
    if (initialized.current) {
      setFilters(next);
    } else {
      initialized.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const fetchResults = useCallback(async (f: Filters) => {
    if (skipFirstFetch.current) {
      skipFirstFetch.current = false;
      return;
    }
    setLoading(true);
    try {
      const qs = toQuery(f);
      const res = await fetch(`/api/products?${qs}`);
      const data = await res.json();
      setResult({ items: data.items ?? [], total: data.total ?? 0, page: data.page ?? 1, pages: data.pages ?? 1 });
    } finally {
      setLoading(false);
    }
  }, []);

  const update = useCallback(
    (patch: Partial<Filters>, resetPage = true) => {
      setFilters((prev) => {
        const next = { ...prev, ...patch };
        if (resetPage && patch.page === undefined) next.page = 1;
        const qs = toQuery(next);
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
        return next;
      });
    },
    [router, pathname]
  );

  useEffect(() => {
    fetchResults(filters);
  }, [filters, fetchResults]);

  const activeChips: { label: string; clear: () => void }[] = [];
  if (filters.q) activeChips.push({ label: `“${filters.q}”`, clear: () => { setSearchDraft(""); update({ q: undefined }); } });
  if (filters.category) activeChips.push({ label: meta.categories.find((c) => c.slug === filters.category)?.name ?? filters.category, clear: () => update({ category: undefined }) });
  if (filters.brand) activeChips.push({ label: filters.brand, clear: () => update({ brand: undefined }) });
  if (filters.gender) activeChips.push({ label: filters.gender === "men" ? "Men" : filters.gender === "women" ? "Women" : "Unisex", clear: () => update({ gender: undefined }) });
  if (filters.type) activeChips.push({ label: filters.type, clear: () => update({ type: undefined }) });
  if (filters.color) activeChips.push({ label: filters.color, clear: () => update({ color: undefined }) });
  if (filters.flag) activeChips.push({ label: meta.flags.find((x) => x.key === filters.flag)?.label ?? filters.flag, clear: () => update({ flag: undefined }) });
  if (filters.minPrice != null || filters.maxPrice != null)
    activeChips.push({
      label: `${filters.minPrice != null ? formatPrice(filters.minPrice) : "$0"} – ${filters.maxPrice != null ? formatPrice(filters.maxPrice) : "any"}`,
      clear: () => { setPriceDraft({ min: "", max: "" }); update({ minPrice: undefined, maxPrice: undefined }); },
    });
  if (filters.inStock) activeChips.push({ label: "In stock", clear: () => update({ inStock: false }) });
  if (filters.minRating) activeChips.push({ label: `${filters.minRating}★ & up`, clear: () => update({ minRating: undefined }) });

  const filterPanel = (
    <div className="space-y-7">
      {/* Search within */}
      <div>
        <p className="field-label">Search</p>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={searchDraft}
            onChange={(e) => setSearchDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && update({ q: searchDraft.trim() || undefined })}
            placeholder="Search watches…"
            className="input pl-9"
          />
        </div>
      </div>

      {/* Categories */}
      <FilterGroup title="Category">
        <ul className="space-y-1">
          <li>
            <button
              onClick={() => update({ category: undefined })}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-sm transition",
                !filters.category ? "bg-gold-soft font-semibold text-gold-dark dark:text-gold" : "text-muted hover:bg-elev hover:text-fg"
              )}
            >
              All watches <span className="text-xs opacity-60">{meta.categories.reduce((s, c) => s + c.count, 0)}</span>
            </button>
          </li>
          {meta.categories.map((c) => (
            <li key={c.slug}>
              <button
                onClick={() => update({ category: filters.category === c.slug ? undefined : c.slug })}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-sm transition",
                  filters.category === c.slug ? "bg-gold-soft font-semibold text-gold-dark dark:text-gold" : "text-muted hover:bg-elev hover:text-fg"
                )}
              >
                {c.name} <span className="text-xs opacity-60">{c.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </FilterGroup>

      {/* Gender */}
      <FilterGroup title="Gender">
        <div className="flex flex-wrap gap-2">
          {[{ v: undefined, l: "All" }, { v: "men", l: "Men" }, { v: "women", l: "Women" }, { v: "unisex", l: "Unisex" }].map((g) => (
            <button
              key={g.l}
              onClick={() => update({ gender: g.v })}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                (filters.gender ?? undefined) === g.v
                  ? "border-gold bg-gold text-white"
                  : "border-line text-muted hover:border-gold hover:text-gold"
              )}
            >
              {g.l}
            </button>
          ))}
        </div>
      </FilterGroup>

      {/* Brands */}
      <FilterGroup title="Brand">
        <ul className="space-y-1">
          <li>
            <button
              onClick={() => update({ brand: undefined })}
              className={cn("block w-full rounded-xl px-2.5 py-1.5 text-left text-sm transition", !filters.brand ? "font-semibold text-gold" : "text-muted hover:text-fg")}
            >
              All brands
            </button>
          </li>
          {meta.brands.map((b) => (
            <li key={b}>
              <button
                onClick={() => update({ brand: filters.brand === b ? undefined : b })}
                className={cn("block w-full rounded-xl px-2.5 py-1.5 text-left text-sm transition", filters.brand === b ? "font-semibold text-gold" : "text-muted hover:text-fg")}
              >
                {b}
              </button>
            </li>
          ))}
        </ul>
      </FilterGroup>

      {/* Price */}
      <FilterGroup title="Price">
        <div className="flex items-center gap-2">
          <input
            inputMode="decimal"
            value={priceDraft.min}
            onChange={(e) => setPriceDraft((p) => ({ ...p, min: e.target.value }))}
            placeholder="Min"
            className="input px-3 py-2"
            aria-label="Minimum price"
          />
          <span className="text-muted">–</span>
          <input
            inputMode="decimal"
            value={priceDraft.max}
            onChange={(e) => setPriceDraft((p) => ({ ...p, max: e.target.value }))}
            placeholder="Max"
            className="input px-3 py-2"
            aria-label="Maximum price"
          />
          <button
            onClick={() => {
              const min = priceDraft.min ? Math.round(Number(priceDraft.min) * 100) : undefined;
              const max = priceDraft.max ? Math.round(Number(priceDraft.max) * 100) : undefined;
              update({ minPrice: Number.isFinite(min as number) ? min : undefined, maxPrice: Number.isFinite(max as number) ? max : undefined });
            }}
            className="rounded-xl bg-ink px-3 py-2.5 text-xs font-bold text-white transition hover:bg-gold dark:bg-white dark:text-ink"
          >
            Go
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[
            { l: "Under $250", min: undefined, max: 25000 },
            { l: "$250–600", min: 25000, max: 60000 },
            { l: "$600–1200", min: 60000, max: 120000 },
            { l: "$1200+", min: 120000, max: undefined },
          ].map((p) => (
            <button
              key={p.l}
              onClick={() => { setPriceDraft({ min: p.min ? String(p.min / 100) : "", max: p.max ? String(p.max / 100) : "" }); update({ minPrice: p.min, maxPrice: p.max }); }}
              className="rounded-full border border-line px-2.5 py-1 text-[11px] font-medium text-muted transition hover:border-gold hover:text-gold"
            >
              {p.l}
            </button>
          ))}
        </div>
      </FilterGroup>

      {/* Watch type */}
      {meta.types.length > 0 && (
        <FilterGroup title="Watch type">
          <div className="flex flex-wrap gap-2">
            {meta.types.map((t) => (
              <button
                key={t}
                onClick={() => update({ type: filters.type === t ? undefined : t })}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition",
                  filters.type === t ? "border-gold bg-gold text-white" : "border-line text-muted hover:border-gold hover:text-gold"
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </FilterGroup>
      )}

      {/* Colors */}
      {meta.colors.length > 0 && (
        <FilterGroup title="Color">
          <div className="flex flex-wrap gap-2.5">
            {meta.colors.map((c) => (
              <button
                key={c.name}
                onClick={() => update({ color: filters.color === c.name ? undefined : c.name })}
                title={c.name}
                aria-label={c.name}
                className={cn(
                  "h-7 w-7 rounded-full border-2 transition",
                  filters.color === c.name ? "border-gold scale-110 ring-2 ring-gold/30" : "border-line"
                )}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </FilterGroup>
      )}

      {/* Rating */}
      <FilterGroup title="Rating">
        <div className="space-y-1.5">
          {[4, 3].map((r) => (
            <button
              key={r}
              onClick={() => update({ minRating: filters.minRating === r ? undefined : r })}
              className={cn("flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-sm transition", filters.minRating === r ? "bg-gold-soft font-semibold" : "text-muted hover:text-fg")}
            >
              <Stars rating={r} size={12} /> &amp; up
            </button>
          ))}
        </div>
      </FilterGroup>

      {/* Availability */}
      <FilterGroup title="Availability">
        <label className="flex cursor-pointer items-center gap-2.5 px-2.5 text-sm text-muted">
          <input
            type="checkbox"
            checked={!!filters.inStock}
            onChange={(e) => update({ inStock: e.target.checked })}
            className="h-4 w-4 rounded border-line accent-[#b08d57]"
          />
          In stock only
        </label>
      </FilterGroup>

      {/* Flags */}
      <FilterGroup title="Collections">
        <div className="flex flex-wrap gap-2">
          {meta.flags.map((f) => (
            <button
              key={f.key}
              onClick={() => update({ flag: filters.flag === f.key ? undefined : f.key })}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                filters.flag === f.key ? "border-gold bg-gold text-white" : "border-line text-muted hover:border-gold hover:text-gold"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </FilterGroup>

      {activeChips.length > 0 && (
        <button
          onClick={() => {
            setSearchDraft("");
            setPriceDraft({ min: "", max: "" });
            update({ q: undefined, brand: undefined, category: undefined, gender: undefined, type: undefined, color: undefined, minPrice: undefined, maxPrice: undefined, inStock: false, minRating: undefined, flag: undefined });
          }}
          className="w-full rounded-xl border border-line py-2.5 text-xs font-bold uppercase tracking-wider text-muted transition hover:border-red-400 hover:text-red-500"
        >
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="container-x py-10 sm:py-14">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-1">
        <nav className="text-xs text-muted" aria-label="Breadcrumb">
          Home <span className="mx-1.5 text-gold">/</span> Shop
          {filters.category && (
            <>
              {" "}
              <span className="mx-1.5 text-gold">/</span>{" "}
              <span className="text-fg">{meta.categories.find((c) => c.slug === filters.category)?.name}</span>
            </>
          )}
        </nav>
        <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">
          {filters.flag === "new"
            ? "New arrivals"
            : filters.flag === "best"
              ? "Best sellers"
              : filters.flag === "featured"
                ? "Featured collection"
                : filters.category
                  ? meta.categories.find((c) => c.slug === filters.category)?.name ?? "The collection"
                  : "All timepieces"}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {loading ? "Updating…" : `${result.total} timepiece${result.total === 1 ? "" : "s"}`}
        </p>
      </div>

      <div className="flex gap-8">
        {/* Desktop sidebar */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto pr-1 pb-6">{filterPanel}</div>
        </aside>

        {/* Main */}
        <div className="min-w-0 flex-1">
          {/* Toolbar */}
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setDrawerOpen(true)}
              className="btn-ghost px-4 py-2.5 lg:hidden"
            >
              <SlidersHorizontal size={15} /> Filters
              {activeChips.length > 0 && (
                <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-gold text-[10px] font-bold text-white">
                  {activeChips.length}
                </span>
              )}
            </button>

            {activeChips.length > 0 && (
              <div className="hidden flex-wrap gap-2 lg:flex">
                {activeChips.map((chip) => (
                  <button
                    key={chip.label}
                    onClick={chip.clear}
                    className="flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold-soft px-3 py-1.5 text-xs font-semibold text-gold-dark transition hover:border-gold dark:text-gold"
                  >
                    {chip.label} <X size={12} />
                  </button>
                ))}
              </div>
            )}

            <div className="ml-auto flex items-center gap-2">
              <label htmlFor="sort" className="hidden text-xs font-semibold uppercase tracking-wider text-muted sm:block">
                Sort
              </label>
              <select
                id="sort"
                value={filters.sort}
                onChange={(e) => update({ sort: e.target.value as Filters["sort"] })}
                className="input w-auto cursor-pointer py-2 pr-8 text-sm"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Grid */}
          <div className="relative min-h-[40vh]">
            {loading && (
              <div className="pointer-events-none absolute inset-0 z-10 bg-bg/50 backdrop-blur-[1px]">
                <div className="absolute right-3 top-3 text-gold">
                  <LoaderCircle size={18} className="animate-spin" />
                </div>
              </div>
            )}

            {result.items.length === 0 && !loading ? (
              <EmptyState
                icon={<LayoutGrid size={24} />}
                title="No timepieces match those filters"
                description="Try widening your price range or clearing a filter or two."
                action={
                  <button
                    onClick={() => {
                      setSearchDraft("");
                      setPriceDraft({ min: "", max: "" });
                      update({ q: undefined, brand: undefined, category: undefined, gender: undefined, type: undefined, color: undefined, minPrice: undefined, maxPrice: undefined, inStock: false, minRating: undefined, flag: undefined });
                    }}
                    className="btn-gold"
                  >
                    Clear filters
                  </button>
                }
              />
            ) : (
              <div
                className={cn(
                  "grid grid-cols-2 gap-x-5 gap-y-10 transition-opacity",
                  loading && "opacity-50"
                )}
              >
                {loading && result.items.length === 0
                  ? Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)
                  : result.items.map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
            )}
          </div>

          <Pagination
            page={result.page}
            pages={result.pages}
            onChange={(page) => {
              update({ page });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          />
        </div>
      </div>

      {/* Mobile filter drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[93] lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-80 max-w-[88vw] flex-col bg-bg shadow-lift">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <span className="font-display text-lg font-semibold">Filters</span>
              <button onClick={() => setDrawerOpen(false)} className="rounded-full p-2 hover:bg-elev" aria-label="Close filters">
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">{filterPanel}</div>
            <div className="border-t border-line p-4">
              <button onClick={() => setDrawerOpen(false)} className="btn-dark w-full">
                Show {result.total} results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-fg">
        {title}
      </p>
      {children}
    </div>
  );
}
