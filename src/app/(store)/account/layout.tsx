import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import db from "@/lib/db";
import { formatDate, initials } from "@/lib/format";
import { AccountNav } from "@/components/account-nav";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "customer") redirect("/login?next=/account");

  const user = db
    .prepare("SELECT id, name, email, phone, avatar_color, created_at FROM users WHERE id = ?")
    .get(Number(session.sub)) as
    | { id: number; name: string; email: string; phone: string | null; avatar_color: string; created_at: string }
    | undefined;

  if (!user) redirect("/login");

  const orderCount = (
    db.prepare("SELECT COUNT(*) AS c FROM orders WHERE user_id = ?").get(user.id) as { c: number }
  ).c;
  const wishlistCount = (
    db.prepare("SELECT COUNT(*) AS c FROM wishlists WHERE user_id = ?").get(user.id) as { c: number }
  ).c;
  const totalSpent = (
    db
      .prepare(
        "SELECT COALESCE(SUM(total_cents), 0) AS t FROM orders WHERE user_id = ? AND status NOT IN ('cancelled','rejected')"
      )
      .get(user.id) as { t: number }
  ).t;

  return (
    <div className="container-x py-10 sm:py-14">
      {/* Header card */}
      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        <div className="relative h-24 bg-ink dark:bg-black">
          <div className="absolute inset-0 opacity-30">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/products/p-01.jpg" alt="" className="h-full w-full object-cover" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 to-transparent" />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4 px-6 pb-6">
          <div className="-mt-10 flex items-end gap-4">
            <span
              className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-card text-xl font-bold text-white shadow-soft"
              style={{ backgroundColor: user.avatar_color }}
            >
              {initials(user.name)}
            </span>
            <div className="pb-1">
              <h1 className="font-display text-2xl font-semibold">{user.name}</h1>
              <p className="text-sm text-muted">
                {user.email} · Member since {formatDate(user.created_at)}
              </p>
            </div>
          </div>
          <dl className="flex gap-6 pb-1 text-center">
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted">Orders</dt>
              <dd className="font-display text-xl font-semibold">{orderCount}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted">Wishlist</dt>
              <dd className="font-display text-xl font-semibold">{wishlistCount}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted">Spent</dt>
              <dd className="font-display text-xl font-semibold">
                ${(totalSpent / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-7 grid gap-7 lg:grid-cols-[230px_1fr]">
        <aside>
          <AccountNav />
          <Link
            href="/"
            className="mt-4 block rounded-xl border border-line px-4 py-3 text-center text-sm font-semibold text-muted transition hover:border-gold hover:text-gold"
          >
            ← Back to store
          </Link>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
