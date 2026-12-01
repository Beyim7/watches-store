"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { User, Package, MapPin, Shield, Bell, Heart, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

const LINKS = [
  { href: "/account", label: "Profile", icon: User },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/security", label: "Password", icon: Shield },
  { href: "/account/notifications", label: "Notifications", icon: Bell },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
];

export function AccountNav() {
  const pathname = usePathname();
  const router = useRouter();

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast.success("Signed out");
    router.push("/");
    router.refresh();
  };

  return (
    <nav className="flex gap-1.5 overflow-x-auto rounded-2xl border border-line bg-card p-2 hide-scrollbar lg:flex-col lg:overflow-visible">
      {LINKS.map((l) => {
        const active = pathname === l.href;
        return (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium transition",
              active
                ? "bg-gold text-white shadow-soft"
                : "text-muted hover:bg-elev hover:text-fg"
            )}
          >
            <l.icon size={16} />
            {l.label}
          </Link>
        );
      })}
      <button
        onClick={logout}
        className="flex shrink-0 items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-medium text-red-500 transition hover:bg-red-50 dark:hover:bg-red-950/30 lg:mt-2"
      >
        <LogOut size={16} /> Sign out
      </button>
    </nav>
  );
}
