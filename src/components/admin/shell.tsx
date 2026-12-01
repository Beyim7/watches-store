"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  Boxes,
  Receipt,
  Users,
  Tags,
  Ticket,
  GalleryHorizontalEnd,
  Settings,
  UserCog,
  Bell,
  Menu,
  X,
  LogOut,
  Store,
  ChevronDown,
  CircleCheck,
  Package,
  MessageSquare,
  TicketPercent,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Boxes },
  { href: "/admin/orders", label: "Orders", icon: Receipt },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket },
  { href: "/admin/content", label: "Content", icon: GalleryHorizontalEnd },
  { href: "/admin/settings", label: "Settings", icon: Settings },
  { href: "/admin/profile", label: "My profile", icon: UserCog },
];

type Notif = {
  id: number;
  type: string;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
};

const TYPE_ICON: Record<string, React.ReactNode> = {
  new_order: <Package size={14} />,
  order_update: <CircleCheck size={14} />,
  stock_alert: <Boxes size={14} />,
  contact: <MessageSquare size={14} />,
  newsletter: <TicketPercent size={14} />,
};

export function AdminShell({
  user,
  children,
}: {
  user: { name: string; email: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [unread, setUnread] = useState(0);
  const bellRef = useRef<HTMLDivElement>(null);

  const loadNotifs = useCallback(() => {
    fetch("/api/admin/notifications")
      .then((r) => (r.ok ? r.json() : { items: [], unread: 0 }))
      .then((data: { items?: Notif[]; unread?: number }) => {
        setNotifs(data.items ?? []);
        setUnread(data.unread ?? 0);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    loadNotifs();
    const t = setInterval(loadNotifs, 45000);
    return () => clearInterval(t);
  }, [loadNotifs]);

  useEffect(() => {
    setMobileOpen(false);
    setBellOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) setBellOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out of dashboard");
    router.push("/admin/login");
    router.refresh();
  };

  const markAllRead = async () => {
    await fetch("/api/admin/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    setUnread(0);
    setNotifs((list) => list.map((n) => ({ ...n, isRead: true })));
  };

  const nav = (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Admin">
      {NAV.map((item) => {
        const active =
          item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition",
              active
                ? "bg-gold text-white shadow-soft"
                : "text-stone-400 hover:bg-white/10 hover:text-white"
            )}
          >
            <item.icon size={17} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-2.5 px-6 py-5">
      <Link href="/" className="font-display text-lg font-semibold tracking-[0.12em] text-white">
        Waleed Watches
        <span className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-gold align-middle" />
      </Link>
      <span className="rounded-full border border-gold/50 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-gold-light">
        Admin
      </span>
    </div>
  );

  return (
    <div className="min-h-screen bg-elev">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col bg-ink lg:flex dark:bg-black">
        {brand}
        {nav}
        <div className="border-t border-white/10 p-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm text-stone-400 transition hover:bg-white/10 hover:text-white"
          >
            <Store size={16} /> View storefront
          </Link>
          <button
            onClick={logout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm text-stone-400 transition hover:bg-white/10 hover:text-red-400"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/60 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-ink lg:hidden dark:bg-black"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between pr-3">
                {brand}
                <button onClick={() => setMobileOpen(false)} className="p-2 text-stone-400" aria-label="Close menu">
                  <X size={19} />
                </button>
              </div>
              {nav}
              <div className="border-t border-white/10 p-4 space-y-1">
                <Link href="/" className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm text-stone-400">
                  <Store size={16} /> View storefront
                </Link>
                <button
                  onClick={logout}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm text-stone-400"
                >
                  <LogOut size={16} /> Sign out
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Content */}
      <div className="lg:pl-60">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-xl p-2 transition hover:bg-elev lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu size={19} />
            </button>
            <div className="hidden sm:block">
              <p className="text-sm font-semibold">Manager dashboard</p>
              <p className="text-[11px] text-muted">Full store control</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Bell */}
            <div className="relative" ref={bellRef}>
              <button
                onClick={() => setBellOpen((v) => !v)}
                className="relative rounded-xl p-2.5 transition hover:bg-elev"
                aria-label="Notifications"
              >
                <Bell size={18} />
                {unread > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </button>
              <AnimatePresence>
                {bellOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 top-full mt-2 w-80 overflow-hidden rounded-2xl border border-line bg-card shadow-lift"
                  >
                    <div className="flex items-center justify-between border-b border-line px-4 py-3">
                      <p className="text-sm font-semibold">Notifications</p>
                      {unread > 0 && (
                        <button onClick={markAllRead} className="text-[11px] font-semibold text-gold hover:underline">
                          Mark all read
                        </button>
                      )}
                    </div>
                    <ul className="max-h-80 overflow-y-auto">
                      {notifs.length === 0 && (
                        <li className="px-4 py-8 text-center text-sm text-muted">You're all caught up.</li>
                      )}
                      {notifs.slice(0, 12).map((n) => {
                        const inner = (
                          <div
                            className={cn(
                              "flex gap-3 border-b border-line px-4 py-3 transition hover:bg-elev",
                              !n.isRead && "bg-gold-soft dark:bg-gold/10"
                            )}
                          >
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
                              {TYPE_ICON[n.type] ?? <Bell size={14} />}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold leading-snug">{n.title}</span>
                              {n.body && <span className="mt-0.5 block truncate text-[11px] text-muted">{n.body}</span>}
                              <span className="mt-0.5 block text-[10px] text-muted">{n.createdAt}</span>
                            </span>
                          </div>
                        );
                        return (
                          <li key={n.id}>
                            {n.link ? <Link href={n.link}>{inner}</Link> : inner}
                          </li>
                        );
                      })}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User */}
            <Link
              href="/admin/profile"
              className="flex items-center gap-2.5 rounded-full border border-line py-1.5 pl-1.5 pr-3.5 transition hover:border-gold"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-xs font-bold text-white">
                {initials(user.name)}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-xs font-semibold leading-tight">{user.name}</span>
                <span className="block text-[10px] text-muted">Manager</span>
              </span>
              <ChevronDown size={13} className="hidden text-muted sm:block" />
            </Link>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
