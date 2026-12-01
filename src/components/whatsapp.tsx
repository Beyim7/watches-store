"use client";

import { MessageCircle } from "lucide-react";

export function WhatsAppButton({ number, name }: { number?: string; name?: string }) {
  if (!number) return null;
  const digits = number.replace(/\D/g, "");
  const href = `https://wa.me/${digits}?text=${encodeURIComponent(
    `Hello ${name || "Waleed Watches"}! I have a question about your watches.`
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="group fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[#25D366] py-3 pl-3.5 pr-4 text-sm font-semibold text-white shadow-lift transition-all duration-300 hover:scale-105 hover:shadow-lift sm:bottom-7 sm:right-7"
      aria-label="Chat with us on WhatsApp"
    >
      <MessageCircle size={19} className="shrink-0" />
      <span className="hidden sm:inline">Chat with us</span>
    </a>
  );
}
