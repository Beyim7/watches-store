import { getSettings } from "@/lib/settings";
import { ContactForm } from "@/components/contact-form";
import { Reveal } from "@/components/motion";
import { Mail, Phone, MapPin, MessageCircle, Clock } from "lucide-react";

export const dynamic = "force-dynamic";

export default function ContactPage() {
  const settings = getSettings();

  const channels = [
    { icon: Mail, label: "Email", value: settings.store_email, href: `mailto:${settings.store_email}` },
    { icon: Phone, label: "Phone", value: settings.store_phone, href: `tel:${settings.store_phone?.replace(/[^+\d]/g, "")}` },
    {
      icon: MessageCircle,
      label: "WhatsApp",
      value: `+${settings.store_whatsapp ?? ""}`,
      href: settings.store_whatsapp ? `https://wa.me/${settings.store_whatsapp.replace(/\D/g, "")}` : undefined,
    },
    { icon: MapPin, label: "Boutique", value: settings.store_address },
    { icon: Clock, label: "Concierge hours", value: "Mon – Sat, 9:00 – 20:00 (local)" },
  ];

  return (
    <div>
      <section className="border-b border-line bg-elev">
        <div className="container-x py-14 text-center sm:py-16">
          <Reveal>
            <p className="eyebrow">We're listening</p>
            <h1 className="mt-3 font-display text-3xl font-semibold sm:text-5xl">Contact us</h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              Questions about sizing, servicing or an existing order? Our concierge team replies
              within one business day.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="container-x grid gap-10 py-14 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        {/* Channels */}
        <Reveal>
          <div className="space-y-3.5">
            {channels.map((c) => {
              const body = (
                <div className="flex items-start gap-4 rounded-2xl border border-line bg-card p-5 transition hover:border-gold/50 hover:shadow-card">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-gold dark:bg-gold/10">
                    <c.icon size={19} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-bold uppercase tracking-widest text-muted">
                      {c.label}
                    </span>
                    <span className="mt-1 block break-words text-sm font-medium text-fg">{c.value}</span>
                  </span>
                </div>
              );
              return c.href ? (
                <a key={c.label} href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">
                  {body}
                </a>
              ) : (
                <div key={c.label}>{body}</div>
              );
            })}
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl bg-ink p-6 text-white dark:bg-black">
            <p className="eyebrow text-gold-light">Need a human?</p>
            <p className="mt-2 text-sm leading-relaxed text-stone-300">
              For order-specific issues, include your order number (e.g.{" "}
              <span className="font-mono text-white">WS-20261128-K3M9</span>) and we will pull it up
              instantly.
            </p>
          </div>
        </Reveal>

        {/* Form */}
        <Reveal delay={0.1}>
          <ContactForm />
        </Reveal>
      </section>
    </div>
  );
}
