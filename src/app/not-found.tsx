import Link from "next/link";
import { Watch } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold-soft text-gold dark:bg-gold/10">
        <Watch size={28} />
      </span>
      <p className="eyebrow mt-6">Error 404</p>
      <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">This page has run out of time</h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
        The page you were looking for doesn&apos;t exist or has moved. Let&apos;s get you back to
        something worth keeping.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-gold px-7 py-3.5">
          Back to home
        </Link>
        <Link href="/shop" className="btn-ghost px-7 py-3.5">
          Browse watches
        </Link>
      </div>
    </div>
  );
}
