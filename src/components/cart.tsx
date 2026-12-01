"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X, Tag, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export type CartItem = {
  productId: number;
  slug: string;
  name: string;
  brand: string;
  priceCents: number;
  compareAtCents: number | null;
  image: string;
  quantity: number;
  color?: string;
  size?: string;
  stock: number;
};

export type AppliedCoupon = {
  code: string;
  type: "percent" | "fixed";
  value: number;
  discountCents: number;
  description: string;
};

type CartContextValue = {
  items: CartItem[];
  add: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  remove: (key: string) => void;
  setQuantity: (key: string, quantity: number) => void;
  clear: () => void;
  count: number;
  subtotal: number;
  coupon: AppliedCoupon | null;
  applyCoupon: (c: AppliedCoupon) => void;
  removeCoupon: () => void;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
};

const STORAGE_KEY = "ws_cart_v1";
const COUPON_KEY = "ws_coupon_v1";

const CartContext = createContext<CartContextValue | null>(null);

export function cartKey(item: Pick<CartItem, "productId" | "color" | "size">) {
  return `${item.productId}|${item.color ?? ""}|${item.size ?? ""}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [isOpen, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
      const rawCoupon = localStorage.getItem(COUPON_KEY);
      if (rawCoupon) setCoupon(JSON.parse(rawCoupon) as AppliedCoupon);
    } catch {
      /* corrupted storage — start fresh */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* ignore quota errors */
    }
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (coupon) localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
      else localStorage.removeItem(COUPON_KEY);
    } catch {
      /* ignore */
    }
  }, [coupon, hydrated]);

  const add = useCallback((item: Omit<CartItem, "quantity">, quantity = 1) => {
    setItems((prev) => {
      const key = cartKey(item);
      const existing = prev.find((i) => cartKey(i) === key);
      if (existing) {
        const nextQty = Math.min(existing.quantity + quantity, existing.stock || 99);
        if (nextQty === existing.quantity) {
          toast.info(`Maximum stock for ${item.name} reached`);
          return prev;
        }
        toast.success(`${item.name} quantity updated`);
        return prev.map((i) => (cartKey(i) === key ? { ...i, quantity: nextQty } : i));
      }
      toast.success(`${item.name} added to bag`);
      return [...prev, { ...item, quantity: Math.min(quantity, item.stock || 99) }];
    });
    setOpen(true);
  }, []);

  const remove = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => cartKey(i) !== key));
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) =>
      prev.map((i) =>
        cartKey(i) === key ? { ...i, quantity: Math.max(1, Math.min(quantity, i.stock || 99)) } : i
      )
    );
  }, []);

  const clear = useCallback(() => {
    setItems([]);
    setCoupon(null);
  }, []);

  const count = useMemo(() => items.reduce((s, i) => s + i.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((s, i) => s + i.priceCents * i.quantity, 0), [items]);

  const value: CartContextValue = {
    items,
    add,
    remove,
    setQuantity,
    clear,
    count,
    subtotal,
    coupon,
    applyCoupon: setCoupon,
    removeCoupon: () => setCoupon(null),
    isOpen,
    setOpen,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

/* ------------------------------- drawer ------------------------------- */

export function CartDrawer() {
  const { items, isOpen, setOpen, remove, setQuantity, count, subtotal, coupon, removeCoupon } = useCart();
  const discount = coupon?.discountCents ?? 0;
  const afterDiscount = Math.max(subtotal - discount, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          />
          <motion.aside
            className="fixed right-0 top-0 z-[91] flex h-full w-full max-w-md flex-col bg-bg shadow-lift"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            aria-label="Shopping bag"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="font-display text-lg font-semibold">
                Your Bag <span className="text-sm font-sans font-normal text-muted">({count})</span>
              </h2>
              <button
                onClick={() => setOpen(false)}
                className="rounded-full p-2 text-muted transition hover:bg-elev hover:text-fg"
                aria-label="Close bag"
              >
                <X size={18} />
              </button>
            </div>

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-elev">
                  <ShoppingBag size={26} className="text-gold" />
                </div>
                <div>
                  <p className="font-display text-lg font-semibold">Your bag is empty</p>
                  <p className="mt-1 text-sm text-muted">Discover a timepiece worth keeping.</p>
                </div>
                <Link href="/shop" onClick={() => setOpen(false)} className="btn-dark">
                  Browse the collection
                </Link>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-5 py-4">
                  <ul className="space-y-4">
                    {items.map((item) => {
                      const key = cartKey(item);
                      return (
                        <li key={key} className="group flex gap-4">
                          <Link
                            href={`/product/${item.slug}`}
                            onClick={() => setOpen(false)}
                            className="h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-elev"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.image}
                              alt={item.name}
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                          </Link>
                          <div className="flex min-w-0 flex-1 flex-col">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                                  {item.brand}
                                </p>
                                <Link
                                  href={`/product/${item.slug}`}
                                  onClick={() => setOpen(false)}
                                  className="block truncate text-sm font-medium hover:text-gold"
                                >
                                  {item.name}
                                </Link>
                                {(item.color || item.size) && (
                                  <p className="mt-0.5 text-xs text-muted">
                                    {[item.color, item.size].filter(Boolean).join(" · ")}
                                  </p>
                                )}
                              </div>
                              <button
                                onClick={() => remove(key)}
                                className="rounded p-1 text-muted transition hover:text-red-500"
                                aria-label={`Remove ${item.name}`}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                            <div className="mt-auto flex items-center justify-between pt-2">
                              <div className="flex items-center rounded-full border border-line">
                                <button
                                  onClick={() => setQuantity(key, item.quantity - 1)}
                                  className="px-2.5 py-1.5 text-muted transition hover:text-fg"
                                  aria-label="Decrease quantity"
                                >
                                  <Minus size={13} />
                                </button>
                                <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                                <button
                                  onClick={() => setQuantity(key, item.quantity + 1)}
                                  className="px-2.5 py-1.5 text-muted transition hover:text-fg"
                                  aria-label="Increase quantity"
                                >
                                  <Plus size={13} />
                                </button>
                              </div>
                              <span className="text-sm font-semibold">
                                {formatPrice(item.priceCents * item.quantity)}
                              </span>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="border-t border-line px-5 py-4">
                  {coupon && (
                    <div className="mb-3 flex items-center justify-between rounded-xl bg-gold-soft px-3 py-2 text-sm">
                      <span className="flex items-center gap-2 text-gold-dark dark:text-gold-light">
                        <Tag size={14} /> {coupon.code} applied
                      </span>
                      <button onClick={removeCoupon} className="text-xs text-muted underline hover:text-fg">
                        remove
                      </button>
                    </div>
                  )}
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between text-muted">
                      <span>Subtotal</span>
                      <span>{formatPrice(subtotal)}</span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-gold">
                        <span>Discount</span>
                        <span>−{formatPrice(discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-semibold text-fg">
                      <span>Estimated total</span>
                      <span>{formatPrice(afterDiscount)}</span>
                    </div>
                    <p className="text-xs text-muted">Shipping &amp; tax calculated at checkout</p>
                  </div>
                  <div className="mt-4 space-y-2">
                    <Link
                      href="/checkout"
                      onClick={() => setOpen(false)}
                      className="btn-gold w-full"
                    >
                      Checkout <ArrowRight size={15} />
                    </Link>
                    <Link
                      href="/cart"
                      onClick={() => setOpen(false)}
                      className="btn-ghost w-full"
                    >
                      View bag
                    </Link>
                  </div>
                </div>
              </>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function CartBadge({ className }: { className?: string }) {
  const { count } = useCart();
  return (
    <span
      className={cn(
        "absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-white",
        count === 0 && "hidden",
        className
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
