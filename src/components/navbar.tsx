"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  Menu,
  X,
  ChevronDown,
  Sun,
  Moon,
  LogOut,
  Package,
  LayoutDashboard,
  Sparkles,
  LoaderCircle,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatPrice, initials } from "@/lib/format";
import { CartBadge, CartDrawer, useCart } from "@/components/cart";
import { useWishlist } from "@/components/wishlist";

type Category = { id: number; slug: string; name: string; productCount?: number };
type SessionUser = { name: string; email: string; role: "customer" | "admin" } | null;

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/collections", label: "Collections" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

type SearchHit = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  priceCents: number;
  compareAtCents: number | null;
  image: string | null;
};

export function Navbar({
  announcement,
  user,
  categories,
}: {
  announcement: string;
  user: SessionUser;
  categories: Category[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { count, setOpen: setCartOpen } = useCart();
  const { ids } = useWishlist();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  // Theme state
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("ws-theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  };

  // Close overlays on navigation
  useEffect(() => {
    setMobileOpen(false);
    setShopOpen(false);
    setSearchOpen(false);
    setAccountOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  // Close account dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Live search with debounce
  useEffect(() => {
    if (query.trim().length < 2) {
      setHits([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products/search?q=${encodeURIComponent(query.trim())}`);
        const data = await res.json();
        setHits(data.items ?? []);
      } catch {
        setHits([]);
      } finally {
        setSearching(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const submitSearch = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      const q = query.trim();
      if (!q) return;
      setSearchOpen(false);
      router.push(`/shop?q=${encodeURIComponent(q)}`);
    },
    [query, router]
  );

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out");
    router.push("/");
    router.refresh();
  };

  const wishlistCount = ids.size;

  return (
    <>
      {/* Announcement */}
      {announcement && (
        <div className="relative z-40 bg-ink text-center text-[11px] font-medium uppercase tracking-[0.22em] text-gold-light dark:bg-black">
          <div className="container-x py-2">{announcement}</div>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
        <div className="container-x flex h-16 items-center justify-between gap-4 lg:h-[72px]">
          {/* Left: mobile menu + logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-full p-2 text-fg transition hover:bg-elev lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <Link href="/" className="group flex items-baseline gap-1" aria-label="Waleed Watches home">
              <span className="font-display text-xl font-semibold tracking-[0.12em] text-fg sm:text-2xl">
                Waleed Watches
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-gold transition group-hover:scale-125" />
            </Link>
          </div>

          {/* Center: desktop nav */}
          <nav className="hidden items-center gap-8 lg:flex" aria-label="Primary">
            {LINKS.map((link) =>
              link.label === "Shop" ? (
                <div
                  key={link.href}
                  className="relative"
                  onMouseEnter={() => setShopOpen(true)}
                  onMouseLeave={() => setShopOpen(false)}
                >
                  <Link
                    href={link.href}
                    className={cn(
                      "group flex items-center gap-1 py-5 text-[12px] font-semibold uppercase tracking-[0.18em] transition",
                      pathname.startsWith("/shop") || pathname.startsWith("/product")
                        ? "text-gold"
                        : "text-fg hover:text-gold"
                    )}
                  >
                    {link.label}
                    <ChevronDown size={13} className={cn("transition-transform", shopOpen && "rotate-180")} />
                    <span className="absolute inset-x-0 bottom-3.5 mx-auto h-px w-0 bg-gold transition-all duration-300 group-hover:w-full" />
                  </Link>
                  <AnimatePresence>
                    {shopOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.22 }}
                        className="absolute left-1/2 top-full w-72 -translate-x-1/2 rounded-2xl border border-line bg-card p-4 shadow-lift"
                      >
                        <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.24em] text-gold">
                          Categories
                        </p>
                        <ul className="space-y-0.5">
                          {categories.map((c) => (
                            <li key={c.id}>
                              <Link
                                href={`/shop?category=${c.slug}`}
                                className="flex items-center justify-between rounded-xl px-2 py-2 text-sm text-fg transition hover:bg-elev hover:text-gold"
                              >
                                {c.name}
                                {typeof c.productCount === "number" && (
                                  <span className="text-xs text-muted">{c.productCount}</span>
                                )}
                              </Link>
                            </li>
                          ))}
                        </ul>
                        <Link
                          href="/shop"
                          className="mt-2 block rounded-xl bg-elev px-2 py-2 text-center text-xs font-semibold uppercase tracking-wider text-fg transition hover:bg-gold hover:text-white"
                        >
                          View all watches
                        </Link>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "group relative py-5 text-[12px] font-semibold uppercase tracking-[0.18em] transition",
                    pathname === link.href ? "text-gold" : "text-fg hover:text-gold"
                  )}
                >
                  {link.label}
                  <span
                    className={cn(
                      "absolute inset-x-0 bottom-3.5 mx-auto h-px bg-gold transition-all duration-300",
                      pathname === link.href ? "w-full" : "w-0 group-hover:w-full"
                    )}
                  />
                </Link>
              )
            )}
          </nav>

          {/* Right: actions */}
          <div className="flex items-center gap-0.5 sm:gap-1.5">
            <button
              onClick={() => setSearchOpen(true)}
              className="rounded-full p-2.5 text-fg transition hover:bg-elev hover:text-gold"
              aria-label="Search"
            >
              <Search size={18} />
            </button>
            <button
              onClick={toggleTheme}
              className="rounded-full p-2.5 text-fg transition hover:bg-elev hover:text-gold"
              aria-label="Toggle theme"
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link
              href="/wishlist"
              className="relative rounded-full p-2.5 text-fg transition hover:bg-elev hover:text-gold"
              aria-label="Wishlist"
            >
              <Heart size={18} />
              {wishlistCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[9px] font-bold text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Account */}
            <div className="relative" ref={accountRef}>
              {user ? (
                <button
                  onClick={() => setAccountOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-full p-1.5 transition hover:bg-elev"
                  aria-label="Account menu"
                >
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: "#b08d57" }}
                  >
                    {initials(user.name)}
                  </span>
                </button>
              ) : (
                <Link
                  href="/login"
                  className="hidden items-center gap-2 rounded-full border border-line px-4 py-2 text-xs font-semibold uppercase tracking-wider transition hover:border-gold hover:text-gold sm:flex"
                >
                  <User size={14} /> Sign in
                </Link>
              )}
              <AnimatePresence>
                {accountOpen && user && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 top-full mt-2 w-56 overflow-hidden rounded-2xl border border-line bg-card shadow-lift"
                  >
                    <div className="border-b border-line px-4 py-3">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-xs text-muted">{user.email}</p>
                    </div>
                    <div className="p-1.5">
                      {user.role === "admin" && (
                        <Link href="/admin" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-elev">
                          <LayoutDashboard size={15} /> Manager dashboard
                        </Link>
                      )}
                      <Link href="/account" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-elev">
                        <User size={15} /> My account
                      </Link>
                      <Link href="/account/orders" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-elev">
                        <Package size={15} /> Orders
                      </Link>
                      <Link href="/wishlist" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition hover:bg-elev">
                        <Heart size={15} /> Wishlist
                      </Link>
                      <button
                        onClick={logout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-red-600 transition hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <LogOut size={15} /> Sign out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Cart */}
            <button
              onClick={() => setCartOpen(true)}
              className="relative rounded-full p-2.5 text-fg transition hover:bg-elev hover:text-gold"
              aria-label="Open shopping bag"
            >
              <ShoppingBag size={18} />
              <CartBadge />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-[80] bg-black/50 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.nav
              className="fixed left-0 top-0 z-[81] flex h-full w-80 max-w-[85vw] flex-col bg-bg shadow-lift lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              aria-label="Mobile"
            >
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <span className="font-display text-lg font-semibold tracking-[0.12em]">Waleed Watches</span>
                <button onClick={() => setMobileOpen(false)} className="rounded-full p-2 hover:bg-elev" aria-label="Close menu">
                  <X size={19} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-5">
                <ul className="space-y-1">
                  {LINKS.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className={cn(
                          "block rounded-xl px-3 py-3 text-sm font-semibold uppercase tracking-widest transition hover:bg-elev",
                          pathname === l.href ? "text-gold" : "text-fg"
                        )}
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mb-2 mt-6 px-3 text-[10px] font-bold uppercase tracking-[0.24em] text-gold">
                  Categories
                </p>
                <ul className="space-y-0.5">
                  {categories.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/shop?category=${c.slug}`}
                        className="block rounded-xl px-3 py-2.5 text-sm text-muted transition hover:bg-elev hover:text-fg"
                      >
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border-t border-line p-5">
                {user ? (
                  <div className="space-y-2">
                    <Link href="/account" className="btn-dark w-full">
                      My account
                    </Link>
                    <button onClick={logout} className="btn-ghost w-full">
                      Sign out
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Link href="/login" className="btn-dark w-full">
                      Sign in
                    </Link>
                    <Link href="/register" className="btn-ghost w-full">
                      Create account
                    </Link>
                  </div>
                )}
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>

      {/* Search overlay */}
      <AnimatePresence>
        {searchOpen && (
          <div className="fixed inset-0 z-[92]">
            <motion.div
              className="absolute inset-0 bg-black/55 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSearchOpen(false)}
            />
            <motion.div
              className="absolute inset-x-0 top-0 border-b border-line bg-bg pb-5 pt-4 shadow-lift"
              initial={{ y: -30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="container-x">
                <form onSubmit={submitSearch} className="flex items-center gap-3">
                  <Search size={20} className="shrink-0 text-gold" />
                  <input
                    ref={searchInputRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search for a watch, brand or collection…"
                    className="h-12 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
                    aria-label="Search products"
                  />
                  {searching && <LoaderCircle size={17} className="animate-spin text-muted" />}
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    className="rounded-full p-2 text-muted transition hover:bg-elev hover:text-fg"
                    aria-label="Close search"
                  >
                    <X size={19} />
                  </button>
                </form>

                {query.trim().length >= 2 && (
                  <div className="mt-3 max-h-[55vh] overflow-y-auto">
                    {hits.length === 0 && !searching ? (
                      <p className="py-6 text-center text-sm text-muted">No timepieces match “{query}”.</p>
                    ) : (
                      <ul className="divide-y divide-line">
                        {hits.map((h) => (
                          <li key={h.id}>
                            <Link
                              href={`/product/${h.slug}`}
                              onClick={() => setSearchOpen(false)}
                              className="flex items-center gap-4 rounded-xl px-3 py-3 transition hover:bg-elev"
                            >
                              <span className="h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-elev">
                                {h.image && (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={h.image} alt="" className="h-full w-full object-cover" />
                                )}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">
                                  {h.brand}
                                </span>
                                <span className="block truncate text-sm font-medium">{h.name}</span>
                              </span>
                              <span className="text-sm font-semibold">{formatPrice(h.priceCents)}</span>
                            </Link>
                          </li>
                        ))}
                        <li>
                          <button
                            onClick={submitSearch}
                            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold text-gold transition hover:bg-elev"
                          >
                            <Sparkles size={14} /> See all results for “{query}”
                          </button>
                        </li>
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <CartDrawer />
    </>
  );
}
