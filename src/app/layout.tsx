import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource/playfair-display/400.css";
import "@fontsource/playfair-display/500.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import "./globals.css";
import { Toaster } from "sonner";
import { CartProvider } from "@/components/cart";

export const metadata: Metadata = {
  metadataBase: new URL("https://waleedwatches.com"),
  title: {
    default: "Waleed Watches — Premium Watches & Fine Timepieces",
    template: "%s | Waleed Watches",
  },
  description:
    "Discover Waleed Watches's collection of luxury, automatic, chronograph and sports watches. Free worldwide shipping over $500, 2-year warranty and 30-day returns.",
  keywords: [
    "luxury watches",
    "automatic watches",
    "chronograph",
    "men's watches",
    "women's watches",
    "smart watches",
    "premium timepieces",
  ],
  openGraph: {
    title: "Waleed Watches — Premium Watches & Fine Timepieces",
    description: "Timeless instruments, crafted for the discerning.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0b" },
  ],
};

const themeScript = `
try {
  var t = localStorage.getItem('ws-theme');
  var dark = t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches);
  if (dark) document.documentElement.classList.add('dark');
} catch (e) {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-bg font-sans text-fg antialiased">
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <CartProvider>{children}</CartProvider>
        <Toaster position="top-center" richColors closeButton toastOptions={{ duration: 3200 }} />
      </body>
    </html>
  );
}
