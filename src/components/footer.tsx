import Link from "next/link";
import { MapPin, Mail, Phone, MessageCircle } from "lucide-react";
import { NewsletterForm } from "@/components/newsletter";

type Props = {
  settings: Record<string, string>;
};

export function Footer({ settings }: Props) {
  const year = new Date().getFullYear();
  let sections: Record<string, boolean> = {};
  try {
    sections = settings.homepage_sections ? JSON.parse(settings.homepage_sections) : {};
  } catch {
    sections = {};
  }
  const showNewsletter = sections.newsletter !== false;
  const shopLinks = [
    { href: "/shop", label: "All Watches" },
    { href: "/shop?flag=new", label: "New Arrivals" },
    { href: "/shop?flag=best", label: "Best Sellers" },
    { href: "/shop?category=limited", label: "Limited Edition" },
    { href: "/shop?category=chronograph", label: "Chronographs" },
  ];
  const companyLinks = [
    { href: "/about", label: "Our Story" },
    { href: "/contact", label: "Contact" },
    { href: "/track", label: "Track Order" },
    { href: "/collections", label: "Collections" },
    { href: "/compare", label: "Compare" },
  ];
  const accountLinks = [
    { href: "/account", label: "My Account" },
    { href: "/account/orders", label: "Order History" },
    { href: "/wishlist", label: "Wishlist" },
    { href: "/login", label: "Sign In" },
    { href: "/register", label: "Register" },
  ];

  return (
    <footer className="mt-24 border-t border-line bg-elev">
      {/* Newsletter band */}
      {showNewsletter && (
      <div className="border-b border-line bg-gold-soft text-fg">
        <div className="container-x flex flex-col items-start justify-between gap-6 py-12 lg:flex-row lg:items-center">
          <div>
            <p className="eyebrow">Private list</p>
            <h3 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">
              Join the Waleed Watches circle
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-muted">
              Early access to new releases, private sales and collector stories. No noise — one letter a month.
            </p>
          </div>
          <NewsletterForm variant="light" />
        </div>
      </div>
      )}

      <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Link href="/" className="flex items-baseline gap-1">
            <span className="font-display text-xl font-semibold tracking-[0.12em]">Waleed Watches</span>
            <span className="h-1.5 w-1.5 rounded-full bg-gold" />
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            {settings.store_tagline
              ? `${settings.store_tagline}. `
              : "Timeless instruments. "}
            Independent watchmaking since 1998 — every Waleed Watches timepiece is inspected, numbered and delivered
            with a five-year international warranty.
          </p>
          <ul className="mt-5 space-y-2 text-sm text-muted">
            <li className="flex items-start gap-2.5">
              <MapPin size={15} className="mt-0.5 shrink-0 text-gold" /> {settings.store_address}
            </li>
            <li className="flex items-center gap-2.5">
              <Mail size={15} className="shrink-0 text-gold" />
              <a href={`mailto:${settings.store_email}`} className="transition hover:text-gold">
                {settings.store_email}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone size={15} className="shrink-0 text-gold" />
              <a href={`tel:${settings.store_phone?.replace(/[^+\d]/g, "")}`} className="transition hover:text-gold">
                {settings.store_phone}
              </a>
            </li>
          </ul>
          <div className="mt-5 flex gap-4 text-xs font-semibold uppercase tracking-widest text-muted">
            <a href={settings.social_instagram || "#"} target="_blank" rel="noreferrer" className="transition hover:text-gold">
              Instagram
            </a>
            <a href={settings.social_facebook || "#"} target="_blank" rel="noreferrer" className="transition hover:text-gold">
              Facebook
            </a>
            <a href={settings.social_twitter || "#"} target="_blank" rel="noreferrer" className="transition hover:text-gold">
              X
            </a>
          </div>
        </div>

        <FooterCol title="Shop" links={shopLinks} />
        <FooterCol title="Company" links={companyLinks} />
        <FooterCol title="Customer Care" links={accountLinks} />
      </div>

      <div className="border-t border-line">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-xs text-muted sm:flex-row">
          <p>© {year} {settings.store_name || "Waleed Watches"} Inc. All rights reserved.</p>
          <p className="flex items-center gap-4">
            <span>Secure payments</span>
            <span className="hidden sm:inline">·</span>
            <span>COD · Bank Transfer</span>
            <span className="hidden sm:inline">·</span>
            <span className="flex items-center gap-1">
              <MessageCircle size={12} className="text-gold" /> Concierge 24/7
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <nav aria-label={title}>
      <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.24em] text-gold">{title}</p>
      <ul className="space-y-2.5">
        {links.map((l) => (
          <li key={l.href + l.label}>
            <Link href={l.href} className="text-sm text-muted transition hover:text-fg">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
