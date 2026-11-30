"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, LoaderCircle, Users, Mail, Phone } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { initials } from "@/lib/format";
import { Badge, EmptyState, Pagination } from "@/components/ui";
import { cn } from "@/lib/utils";

type Customer = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  avatarColor: string;
  joinedAt: string;
  orderCount: number;
  spendCents: number;
  lastOrder: string | null;
};

export default function AdminCustomersPage() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{ items: Customer[]; total: number; page: number; pages: number }>({
    items: [],
    total: 0,
    page: 1,
    pages: 1,
  });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams();
      if (q) sp.set("q", q);
      sp.set("page", String(page));
      const res = await fetch(`/api/admin/customers?${sp}`);
      const data = await res.json();
      setResult({ items: data.items ?? [], total: data.total ?? 0, page: data.page ?? 1, pages: data.pages ?? 1 });
    } finally {
      setLoading(false);
    }
  }, [q, page]);

  useEffect(() => {
    const t = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [load, q]);

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Relationships</p>
        <h1 className="mt-1.5 font-display text-2xl font-semibold sm:text-3xl">Customers</h1>
        <p className="mt-1 text-sm text-muted">{result.total} registered customer{result.total === 1 ? "" : "s"}</p>
      </div>

      <div className="relative max-w-md">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          placeholder="Search name, email or phone…"
          className="input pl-10"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-card">
        {loading && result.items.length === 0 ? (
          <div className="flex justify-center py-20 text-gold">
            <LoaderCircle size={22} className="animate-spin" />
          </div>
        ) : result.items.length === 0 ? (
          <div className="p-6">
            <EmptyState icon={<Users size={24} />} title="No customers found" description="Try another search." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-line bg-elev text-left text-[11px] uppercase tracking-wider text-muted">
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Contact</th>
                  <th className="px-5 py-3.5">Orders</th>
                  <th className="px-5 py-3.5">Total spend</th>
                  <th className="px-5 py-3.5">Last order</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5" />
                </tr>
              </thead>
              <tbody className={cn(loading && "opacity-60")}>
                {result.items.map((c) => (
                  <tr key={c.id} className="border-b border-line/70 transition hover:bg-elev/50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-bold text-white"
                          style={{ backgroundColor: c.avatarColor }}
                        >
                          {initials(c.name)}
                        </span>
                        <span>
                          <span className="block font-medium">{c.name}</span>
                          <span className="block text-xs text-muted">Joined {c.joinedAt}</span>
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="flex items-center gap-1.5 text-xs text-muted">
                        <Mail size={12} /> {c.email}
                      </span>
                      {c.phone && (
                        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                          <Phone size={12} /> {c.phone}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-semibold">{c.orderCount}</td>
                    <td className="px-5 py-3.5 font-semibold">{formatPrice(c.spendCents)}</td>
                    <td className="px-5 py-3.5 text-xs text-muted">{c.lastOrder ?? "—"}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={c.status === "active" ? "success" : "danger"}>{c.status}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/admin/customers/${c.id}`}
                        className="text-xs font-semibold text-gold hover:underline"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination page={result.page} pages={result.pages} onChange={setPage} />
    </div>
  );
}
