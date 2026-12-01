"use client";

import { useEffect, useState } from "react";

function diff(target: number) {
  const ms = Math.max(target - Date.now(), 0);
  return {
    hours: Math.floor(ms / 3_600_000),
    minutes: Math.floor((ms % 3_600_000) / 60_000),
    seconds: Math.floor((ms % 60_000) / 1000),
  };
}

export function Countdown({ endsAt, className }: { endsAt: string; className?: string }) {
  const target = new Date(endsAt.includes("T") ? endsAt : endsAt.replace(" ", "T") + "Z").getTime();
  const [left, setLeft] = useState(() => diff(target));

  useEffect(() => {
    const t = setInterval(() => setLeft(diff(target)), 1000);
    return () => clearInterval(t);
  }, [target]);

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className={className} role="timer" aria-label="Sale ends in">
      {[
        { v: left.hours, l: "hrs" },
        { v: left.minutes, l: "min" },
        { v: left.seconds, l: "sec" },
      ].map((u) => (
        <div
          key={u.l}
          className="flex min-w-[64px] flex-col items-center rounded-xl border border-white/15 bg-white/10 px-3 py-2 backdrop-blur"
        >
          <span className="font-display text-2xl font-bold tabular-nums text-white">{pad(u.v)}</span>
          <span className="text-[10px] font-semibold uppercase tracking-widest text-white/60">
            {u.l}
          </span>
        </div>
      ))}
    </div>
  );
}
