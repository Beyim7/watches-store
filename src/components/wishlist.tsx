"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

type WishlistValue = {
  ids: Set<number>;
  ready: boolean;
  toggle: (productId: number, productName?: string) => Promise<void>;
  has: (productId: number) => boolean;
};

const Ctx = createContext<WishlistValue | null>(null);

export function WishlistProvider({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const [ids, setIds] = useState<Set<number>>(new Set());
  const [ready, setReady] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!enabled) {
      setReady(true);
      return;
    }
    let cancelled = false;
    fetch("/api/account/wishlist")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: { id: number }[] }) => {
        if (!cancelled) setIds(new Set((data.items ?? []).map((i) => i.id)));
      })
      .catch(() => undefined)
      .finally(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const toggle = useCallback(
    async (productId: number, productName?: string) => {
      if (!enabled) {
        toast.info("Sign in to save items to your wishlist");
        router.push("/login?next=/wishlist");
        return;
      }
      const prev = new Set(ids);
      setIds((cur) => {
        const next = new Set(cur);
        if (next.has(productId)) next.delete(productId);
        else next.add(productId);
        return next;
      });
      try {
        const res = await fetch("/api/account/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        });
        if (!res.ok) throw new Error();
        const data = (await res.json()) as { active: boolean };
        toast.success(data.active ? `${productName ?? "Item"} saved to wishlist` : "Removed from wishlist");
      } catch {
        setIds(prev);
        toast.error("Could not update wishlist");
      }
    },
    [enabled, ids, router]
  );

  return (
    <Ctx.Provider value={{ ids, ready, toggle, has: (id) => ids.has(id) }}>{children}</Ctx.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
