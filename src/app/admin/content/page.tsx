"use client";

import { useCallback, useEffect, useState } from "react";
import {
  GalleryHorizontalEnd,
  LoaderCircle,
  MessageSquare,
  Pencil,
  Plus,
  Quote,
  TicketPercent,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge, ConfirmDialog, EmptyState, Field, Modal, Toggle } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { cn } from "@/lib/utils";

type Banner = {
  id: number;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkUrl: string;
  position: "promo" | "collection";
  sortOrder: number;
  isActive: boolean;
};

type Testimonial = {
  id: number;
  name: string;
  role: string;
  quote: string;
  rating: number;
  sortOrder: number;
  isActive: boolean;
};

type Message = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt: string;
};

type Subscriber = { id: number; email: string; source: string; createdAt: string };

type Tab = "banners" | "testimonials" | "messages" | "subscribers";

export default function AdminContentPage() {
  const [tab, setTab] = useState<Tab>("banners");
  const [banners, setBanners] = useState<Banner[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);

  const [bannerDraft, setBannerDraft] = useState<Partial<Banner> | null>(null);
  const [testDraft, setTestDraft] = useState<Partial<Testimonial> | null>(null);
  const [saveBusy, setSaveBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<
    { kind: "banner" | "testimonial"; item: Banner | Testimonial } | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([
      fetch("/api/admin/banners").then((r) => (r.ok ? r.json() : { items: [] })),
      fetch("/api/admin/testimonials").then((r) => (r.ok ? r.json() : { items: [] })),
      fetch("/api/admin/settings").then((r) => (r.ok ? r.json() : { contactMessages: [], subscribers: [] })),
    ])
      .then(([b, t, s]: [{ items?: Banner[] }, { items?: Testimonial[] }, { contactMessages?: Message[]; subscribers?: Subscriber[] }]) => {
        setBanners(b.items ?? []);
        setTestimonials(t.items ?? []);
        setMessages(s.contactMessages ?? []);
        setSubscribers(s.subscribers ?? []);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const saveBanner = async () => {
    if (!bannerDraft) return;
    if (!bannerDraft.title?.trim()) return toast.error("Enter a title");
    setSaveBusy(true);
    try {
      const res = await fetch(
        bannerDraft.id ? `/api/admin/banners/${bannerDraft.id}` : "/api/admin/banners",
        {
          method: bannerDraft.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: bannerDraft.title,
            subtitle: bannerDraft.subtitle ?? "",
            imageUrl: bannerDraft.imageUrl ?? "",
            linkUrl: bannerDraft.linkUrl ?? "/shop",
            position: bannerDraft.position ?? "promo",
            sortOrder: bannerDraft.sortOrder ?? 0,
            isActive: bannerDraft.isActive ?? true,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      toast.success(bannerDraft.id ? "Banner updated" : "Banner created");
      setBannerDraft(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaveBusy(false);
    }
  };

  const saveTestimonial = async () => {
    if (!testDraft) return;
    if (!testDraft.name?.trim() || !testDraft.quote || testDraft.quote.length < 10)
      return toast.error("Name and a quote (10+ chars) are required");
    setSaveBusy(true);
    try {
      const res = await fetch(
        testDraft.id ? `/api/admin/testimonials/${testDraft.id}` : "/api/admin/testimonials",
        {
          method: testDraft.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: testDraft.name,
            role: testDraft.role ?? "",
            quote: testDraft.quote,
            rating: testDraft.rating ?? 5,
            sortOrder: testDraft.sortOrder ?? 0,
            isActive: testDraft.isActive ?? true,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      toast.success(testDraft.id ? "Testimonial updated" : "Testimonial added");
      setTestDraft(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaveBusy(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const url =
        deleteTarget.kind === "banner"
          ? `/api/admin/banners/${(deleteTarget.item as Banner).id}`
          : `/api/admin/testimonials/${(deleteTarget.item as Testimonial).id}`;
      const res = await fetch(url, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete");
      toast.success("Deleted");
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setDeleting(false);
    }
  };

  const toggleBanner = async (b: Banner) => {
    await fetch(`/api/admin/banners/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !b.isActive }),
    }).then((r) => (r.ok ? load() : toast.error("Failed")));
  };

  const toggleTestimonial = async (t: Testimonial) => {
    await fetch(`/api/admin/testimonials/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !t.isActive }),
    }).then((r) => (r.ok ? load() : toast.error("Failed")));
  };

  const TABS: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: "banners", label: "Banners", icon: <GalleryHorizontalEnd size={15} /> },
    { key: "testimonials", label: "Testimonials", icon: <Quote size={15} /> },
    { key: "messages", label: "Messages", icon: <MessageSquare size={15} /> },
    { key: "subscribers", label: "Newsletter", icon: <TicketPercent size={15} /> },
  ];

  const unread = messages.filter((m) => !m.isRead).length;

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Website</p>
        <h1 className="mt-1.5 font-display text-2xl font-semibold sm:text-3xl">Content</h1>
        <p className="mt-1 text-sm text-muted">Banners, testimonials, inbox and subscribers</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition",
              tab === t.key ? "border-gold bg-gold text-white" : "border-line text-muted hover:border-gold hover:text-gold"
            )}
          >
            {t.icon} {t.label}
            {t.key === "messages" && unread > 0 && (
              <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] text-white">
                {unread}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20 text-gold">
          <LoaderCircle size={22} className="animate-spin" />
        </div>
      ) : (
        <>
          {/* ============ BANNERS ============ */}
          {tab === "banners" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => setBannerDraft({ position: "promo", isActive: true, sortOrder: 0 })} className="btn-gold px-5 py-2.5 text-xs">
                  <Plus size={14} /> Add banner
                </button>
              </div>
              {banners.length === 0 ? (
                <EmptyState title="No banners" description="Create promotional banners for the homepage." />
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {banners.map((b) => (
                    <Reveal key={b.id}>
                      <div className="overflow-hidden rounded-2xl border border-line bg-card">
                        <div className="relative h-36 bg-ink">
                          {b.imageUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={b.imageUrl} alt="" className="h-full w-full object-cover opacity-80" />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                          <div className="absolute inset-x-0 bottom-0 p-4">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-gold-light">
                              {b.position === "promo" ? "Promo banner" : "Collection card"}
                            </p>
                            <p className="font-display text-lg font-semibold text-white">{b.title}</p>
                          </div>
                          <span className="absolute right-3 top-3">
                            <Badge tone={b.isActive ? "success" : "default"}>{b.isActive ? "Live" : "Hidden"}</Badge>
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                          <p className="min-w-0 flex-1 truncate text-xs text-muted">
                            {b.subtitle} → {b.linkUrl}
                          </p>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => toggleBanner(b)}
                              className="rounded-lg border border-line px-3 py-1.5 text-[11px] font-semibold text-muted hover:border-gold hover:text-gold"
                            >
                              {b.isActive ? "Hide" : "Show"}
                            </button>
                            <button onClick={() => setBannerDraft(b)} className="rounded-lg border border-line p-2 text-muted hover:border-gold hover:text-gold" aria-label="Edit">
                              <Pencil size={13} />
                            </button>
                            <button
                              onClick={() => setDeleteTarget({ kind: "banner", item: b })}
                              className="rounded-lg border border-line p-2 text-muted hover:border-red-400 hover:text-red-500"
                              aria-label="Delete"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </Reveal>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============ TESTIMONIALS ============ */}
          {tab === "testimonials" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <button onClick={() => setTestDraft({ rating: 5, isActive: true, sortOrder: 0 })} className="btn-gold px-5 py-2.5 text-xs">
                  <Plus size={14} /> Add testimonial
                </button>
              </div>
              {testimonials.length === 0 ? (
                <EmptyState title="No testimonials" description="Add customer quotes to build trust on the homepage." />
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {testimonials.map((t) => (
                    <Reveal key={t.id}>
                      <div className="flex h-full flex-col rounded-2xl border border-line bg-card p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-semibold">{t.name}</p>
                            <p className="text-xs text-muted">{t.role}</p>
                          </div>
                          <Badge tone={t.isActive ? "success" : "default"}>{t.isActive ? "Live" : "Hidden"}</Badge>
                        </div>
                        <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">“{t.quote}”</p>
                        <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                          <span className="text-xs font-bold text-gold">{"★".repeat(t.rating)}{"☆".repeat(5 - t.rating)}</span>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => toggleTestimonial(t)}
                              className="rounded-lg border border-line px-3 py-1.5 text-[11px] font-semibold text-muted hover:border-gold hover:text-gold"
                            >
                              {t.isActive ? "Hide" : "Show"}
                            </button>
                            <button onClick={() => setTestDraft(t)} className="rounded-lg border border-line p-2 text-muted hover:border-gold hover:text-gold" aria-label="Edit">
                              <Pencil size={13} />
                            </button>
                            <button
                              onClick={() => setDeleteTarget({ kind: "testimonial", item: t })}
                              className="rounded-lg border border-line p-2 text-muted hover:border-red-400 hover:text-red-500"
                              aria-label="Delete"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </Reveal>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============ MESSAGES ============ */}
          {tab === "messages" && (
            <div className="space-y-3">
              {messages.length === 0 ? (
                <EmptyState icon={<MessageSquare size={24} />} title="Inbox is empty" description="Contact-form messages arrive here." />
              ) : (
                messages.map((m) => (
                  <Reveal key={m.id}>
                    <div className={cn("rounded-2xl border bg-card p-5", m.isRead ? "border-line" : "border-gold/50 bg-gold-soft/50 dark:bg-gold/10")}>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {!m.isRead && <Badge tone="gold">New</Badge>}
                        <p className="font-semibold">{m.subject}</p>
                        <span className="ml-auto text-xs text-muted">{m.createdAt}</span>
                      </div>
                      <p className="mt-2 text-sm text-muted">
                        From <strong className="text-fg">{m.name}</strong> · {m.email}
                        {m.phone ? ` · ${m.phone}` : ""}
                      </p>
                      <p className="mt-2.5 rounded-xl bg-elev p-3.5 text-sm leading-relaxed">{m.message}</p>
                      <div className="mt-3 flex gap-3 text-xs font-semibold">
                        <a href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`} className="text-gold hover:underline">
                          Reply by email →
                        </a>
                      </div>
                    </div>
                  </Reveal>
                ))
              )}
            </div>
          )}

          {/* ============ SUBSCRIBERS ============ */}
          {tab === "subscribers" && (
            <div className="overflow-hidden rounded-2xl border border-line bg-card">
              {subscribers.length === 0 ? (
                <div className="p-6">
                  <EmptyState title="No subscribers yet" description="Newsletter signups appear here instantly." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-line bg-elev text-left text-[11px] uppercase tracking-wider text-muted">
                        <th className="px-5 py-3.5">Email</th>
                        <th className="px-5 py-3.5">Source</th>
                        <th className="px-5 py-3.5">Joined</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subscribers.map((s) => (
                        <tr key={s.id} className="border-b border-line/70">
                          <td className="px-5 py-3 font-medium">{s.email}</td>
                          <td className="px-5 py-3 text-muted capitalize">{s.source}</td>
                          <td className="px-5 py-3 text-xs text-muted">{s.createdAt}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Banner modal */}
      <Modal open={!!bannerDraft} onClose={() => setBannerDraft(null)} maxWidth="max-w-xl" label="Banner form">
        {bannerDraft && (
          <div className="p-6">
            <h3 className="font-display text-lg font-semibold">{bannerDraft.id ? "Edit banner" : "New banner"}</h3>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Title *" className="sm:col-span-2">
                <input className="input" value={bannerDraft.title ?? ""} onChange={(e) => setBannerDraft((d) => ({ ...d!, title: e.target.value }))} />
              </Field>
              <Field label="Subtitle" className="sm:col-span-2">
                <input className="input" value={bannerDraft.subtitle ?? ""} onChange={(e) => setBannerDraft((d) => ({ ...d!, subtitle: e.target.value }))} />
              </Field>
              <Field label="Image URL" className="sm:col-span-2" hint="Relative (/products/…) or absolute https URL.">
                <input className="input" value={bannerDraft.imageUrl ?? ""} onChange={(e) => setBannerDraft((d) => ({ ...d!, imageUrl: e.target.value }))} placeholder="/products/p-03.jpg" />
              </Field>
              <Field label="Link URL">
                <input className="input" value={bannerDraft.linkUrl ?? ""} onChange={(e) => setBannerDraft((d) => ({ ...d!, linkUrl: e.target.value }))} placeholder="/shop?category=chronograph" />
              </Field>
              <Field label="Position">
                <select
                  className="input cursor-pointer"
                  value={bannerDraft.position ?? "promo"}
                  onChange={(e) => setBannerDraft((d) => ({ ...d!, position: e.target.value as "promo" | "collection" }))}
                >
                  <option value="promo">Promo (offers section)</option>
                  <option value="collection">Collection card</option>
                </select>
              </Field>
              <Field label="Sort order">
                <input className="input" type="number" min={0} value={bannerDraft.sortOrder ?? 0} onChange={(e) => setBannerDraft((d) => ({ ...d!, sortOrder: Number(e.target.value) }))} />
              </Field>
              <label className="flex items-center gap-3 self-end pb-2">
                <Toggle checked={bannerDraft.isActive ?? true} onChange={(v) => setBannerDraft((d) => ({ ...d!, isActive: v }))} label="Active" />
                <span className="text-sm font-semibold">{bannerDraft.isActive !== false ? "Visible" : "Hidden"}</span>
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setBannerDraft(null)} className="btn-ghost px-5 py-2.5">
                <X size={14} /> Cancel
              </button>
              <button onClick={saveBanner} disabled={saveBusy} className="btn-gold px-6 py-2.5">
                {saveBusy && <LoaderCircle size={14} className="animate-spin" />} Save banner
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Testimonial modal */}
      <Modal open={!!testDraft} onClose={() => setTestDraft(null)} maxWidth="max-w-xl" label="Testimonial form">
        {testDraft && (
          <div className="p-6">
            <h3 className="font-display text-lg font-semibold">{testDraft.id ? "Edit testimonial" : "New testimonial"}</h3>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Name *">
                <input className="input" value={testDraft.name ?? ""} onChange={(e) => setTestDraft((d) => ({ ...d!, name: e.target.value }))} />
              </Field>
              <Field label="Role / location">
                <input className="input" value={testDraft.role ?? ""} onChange={(e) => setTestDraft((d) => ({ ...d!, role: e.target.value }))} placeholder="Collector, London" />
              </Field>
              <Field label="Quote *" className="sm:col-span-2">
                <textarea className="input resize-none" rows={4} value={testDraft.quote ?? ""} onChange={(e) => setTestDraft((d) => ({ ...d!, quote: e.target.value }))} />
              </Field>
              <Field label="Rating">
                <select className="input cursor-pointer" value={testDraft.rating ?? 5} onChange={(e) => setTestDraft((d) => ({ ...d!, rating: Number(e.target.value) }))}>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} stars</option>
                  ))}
                </select>
              </Field>
              <Field label="Sort order">
                <input className="input" type="number" min={0} value={testDraft.sortOrder ?? 0} onChange={(e) => setTestDraft((d) => ({ ...d!, sortOrder: Number(e.target.value) }))} />
              </Field>
              <label className="flex items-center gap-3 sm:col-span-2">
                <Toggle checked={testDraft.isActive ?? true} onChange={(v) => setTestDraft((d) => ({ ...d!, isActive: v }))} label="Active" />
                <span className="text-sm font-semibold">{testDraft.isActive !== false ? "Visible on homepage" : "Hidden"}</span>
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setTestDraft(null)} className="btn-ghost px-5 py-2.5">
                <X size={14} /> Cancel
              </button>
              <button onClick={saveTestimonial} disabled={saveBusy} className="btn-gold px-6 py-2.5">
                {saveBusy && <LoaderCircle size={14} className="animate-spin" />} Save
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this item?"
        message="It will be removed from the website immediately."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={remove}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
