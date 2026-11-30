import { Award, Gem, HeartHandshake, Timer } from "lucide-react";
import { Reveal, Stagger, StaggerItem, Counter } from "@/components/motion";
import { Stars } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function AboutPage() {
  const milestones = [
    { year: "1998", title: "The first workshop", body: "AURELIA is founded above a jewellery atelier in Geneva with a team of five watchmakers." },
    { year: "2007", title: "The Abyss line", body: "Our first in-house diver rated to 300 m becomes a cult favourite among collectors." },
    { year: "2016", title: "Global delivery", body: "Direct-to-collector shipping launches across 40 countries with white-glove logistics." },
    { year: "2026", title: "The Obsidian Reserve", body: "Our most refined automatic to date — individually numbered and individually inspected." },
  ];

  const values = [
    { icon: Timer, title: "Precision first", body: "Every movement is regulated in five positions and tested for 15 days before it earns the AURELIA seal." },
    { icon: Gem, title: "Honest materials", body: "Sapphire crystal, 316L steel and certified leather — no shortcuts, no plated substitutes." },
    { icon: HeartHandshake, title: "Lifetime care", body: "Free pressure tests, discounted servicing and a five-year international warranty on every piece." },
    { icon: Award, title: "Limited by choice", body: "We produce in small batches so quality stays consistent and your watch stays uncommon." },
  ];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink text-white dark:bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/products/p-04.jpg" alt="" className="absolute inset-0 h-full w-full object-cover object-right opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-transparent" />
        <div className="container-x relative py-20 sm:py-28">
          <Reveal>
            <p className="eyebrow text-gold-light">Our story</p>
            <h1 className="mt-4 max-w-2xl font-display text-4xl font-semibold sm:text-5xl lg:text-6xl">
              Instruments for a life
              <span className="block italic text-gold-light">measured in moments.</span>
            </h1>
            <p className="mt-5 max-w-xl leading-relaxed text-stone-300">
              For more than two decades we have built watches the slow way — small batches, human
              hands, and an obsession with the details nobody is supposed to notice.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-line bg-bg">
        <div className="container-x grid grid-cols-2 gap-8 py-14 lg:grid-cols-4">
          {[
            { value: 27, suffix: "+", label: "Years of watchmaking" },
            { value: 52, suffix: "k+", label: "Collectors worldwide" },
            { value: 4.9, suffix: "", label: "Average rating", decimals: 1 },
            { value: 40, suffix: "+", label: "Countries served" },
          ].map((s, i) => (
            <Reveal key={s.label} delay={i * 0.07} className="text-center">
              <p className="font-display text-4xl font-semibold text-gold sm:text-5xl">
                <Counter value={s.value} suffix={s.suffix} decimals={s.decimals ?? 0} />
              </p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-widest text-muted">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Narrative */}
      <section className="container-x grid items-center gap-12 py-20 lg:grid-cols-2">
        <Reveal>
          <div className="relative overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/products/p-08.jpg" alt="Vintage-inspired AURELIA timepiece" className="w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <p className="eyebrow">Craft &amp; conviction</p>
          <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">
            We would rather make 400 watches perfectly than 40,000 adequately.
          </h2>
          <p className="mt-5 leading-relaxed text-muted">
            Each AURELIA begins as a block of steel and a conversation about proportion. Our
            designers obsess over the ratio between bezel and dial; our watchmakers hand-decage
            bridges that will never be seen without a loupe. The result is a watch that feels
            considered the moment it touches your wrist.
          </p>
          <p className="mt-4 leading-relaxed text-muted">
            We sell directly to you — no distributor markups, no boutique overhead — which is how
            a watch of this finish stays within reach.
          </p>
          <div className="mt-7 flex items-center gap-4">
            <Stars rating={4.9} size={17} />
            <span className="text-sm text-muted">
              <strong className="text-fg">4.9/5</strong> from 2,400+ verified reviews
            </span>
          </div>
        </Reveal>
      </section>

      {/* Values */}
      <section className="bg-elev py-20">
        <div className="container-x">
          <Reveal className="mb-10 text-center">
            <p className="eyebrow">What we stand for</p>
            <h2 className="mt-2.5 font-display text-3xl font-semibold sm:text-4xl">Our values</h2>
          </Reveal>
          <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((v) => (
              <StaggerItem key={v.title}>
                <div className="h-full rounded-2xl border border-line bg-card p-6 transition hover:-translate-y-1.5 hover:shadow-soft">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-soft text-gold dark:bg-gold/10">
                    <v.icon size={20} />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold">{v.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{v.body}</p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Timeline */}
      <section className="container-x py-20">
        <Reveal className="mb-10 text-center">
          <p className="eyebrow">Milestones</p>
          <h2 className="mt-2.5 font-display text-3xl font-semibold sm:text-4xl">The journey so far</h2>
        </Reveal>
        <ol className="relative mx-auto max-w-2xl space-y-10 before:absolute before:left-[7px] before:top-2 before:h-[calc(100%-16px)] before:w-px before:bg-line">
          {milestones.map((m, i) => (
            <Reveal key={m.year} delay={i * 0.08}>
              <li className="relative pl-9">
                <span className="absolute left-0 top-1.5 h-4 w-4 rounded-full border-4 border-bg bg-gold" />
                <p className="font-mono text-sm font-bold text-gold">{m.year}</p>
                <h3 className="mt-1 font-display text-lg font-semibold">{m.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{m.body}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>
    </div>
  );
}
