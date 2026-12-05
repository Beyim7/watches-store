"use client";

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="rounded-lg bg-black px-5 py-2 text-sm font-semibold text-white hover:bg-stone-700"
    >
      Print / Save PDF
    </button>
  );
}
