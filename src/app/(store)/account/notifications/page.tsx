"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { cn } from "@/lib/utils";

type Notif = {
  id: number;
  type: string;
  title: string;
  body: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
};

export default function NotificationsPage() {
  const [items, setItems] = useState<Notif[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    fetch("/api/account/notifications")
      .then((r) => (r.ok ? r.json() : { items: [], unread: 0 }))
      .then((data: { items?: Notif[]; unread?: number }) => {
        setItems(data.items ?? []);
        setUnread(data.unread ?? 0);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const markAll = async () => {
    try {
      await fetch("/api/account/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      setItems((list) => list.map((n) => ({ ...n, isRead: true })));
      setUnread(0);
      toast.success("All notifications marked as read");
    } catch {
      toast.error("Could not update notifications");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20 text-gold">
        <LoaderCircle size={22} className="animate-spin" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<Bell size={24} />}
        title="No notifications"
        description="Order updates and exclusive offers will appear here."
      />
    );
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-display text-xl font-semibold">
          Notifications {unread > 0 && <span className="text-sm font-sans font-normal text-gold">({unread} new)</span>}
        </h2>
        {unread > 0 && (
          <button onClick={markAll} className="flex items-center gap-1.5 text-xs font-semibold text-gold hover:underline">
            <CheckCheck size={14} /> Mark all read
          </button>
        )}
      </div>

      <ul className="space-y-3">
        {items.map((n, i) => {
          const inner = (
            <div
              className={cn(
                "flex gap-4 rounded-xl border p-4 transition",
                n.isRead ? "border-line bg-card" : "border-gold/40 bg-gold-soft dark:bg-gold/10"
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                  n.isRead ? "bg-elev text-muted" : "bg-gold text-white"
                )}
              >
                <Bell size={15} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={cn("text-sm", n.isRead ? "" : "font-semibold")}>{n.title}</p>
                  <span className="text-xs text-muted">{n.createdAt}</span>
                </div>
                {n.body && <p className="mt-1 text-sm text-muted">{n.body}</p>}
              </div>
            </div>
          );
          return (
            <Reveal key={n.id} delay={Math.min(i, 6) * 0.04}>
              {n.link ? <Link href={n.link}>{inner}</Link> : inner}
            </Reveal>
          );
        })}
      </ul>
    </div>
  );
}
