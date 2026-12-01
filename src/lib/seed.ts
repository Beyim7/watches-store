import bcrypt from "bcryptjs";
import type { DB } from "./db";

const DAY = 86_400_000;

function ago(days: number, hours = 0): string {
  const d = new Date(Date.now() - days * DAY - hours * 3_600_000);
  return d.toISOString().slice(0, 19).replace("T", " ");
}

const DEFAULT_SETTINGS: Record<string, string> = {
  store_name: "Waleed Watches",
  store_tagline: "Timeless Instruments",
  store_email: "hello@waleedwatches.com",
  store_phone: "+1 (800) 555-0199",
  store_whatsapp: "15551234567",
  store_address: "584 Fifth Avenue, New York, NY 10036, USA",
  store_currency: "USD",
  announcement: "Complimentary worldwide shipping on orders over $500",
  shipping_flat_cents: "1500",
  free_shipping_threshold_cents: "50000",
  tax_rate_percent: "5",
  cod_enabled: "1",
  bank_enabled: "1",
  bank_details:
    "First Metropolitan Bank\nAccount name: Waleed Watches Inc.\nAccount number: 0000 1234 5678\nSWIFT: FMTBUS00",
  low_stock_threshold: "5",
  homepage_sections: JSON.stringify({
    whyUs: true,
    offers: true,
    testimonials: true,
    newsletter: true,
  }),
  social_instagram: "https://instagram.com",
  social_facebook: "https://facebook.com",
  social_twitter: "https://x.com",
};

const CATEGORIES = [
  { slug: "luxury", name: "Luxury Watches", description: "Exceptional craftsmanship for the most discerning collectors." },
  { slug: "mens", name: "Men's Watches", description: "Refined instruments designed for the modern gentleman." },
  { slug: "womens", name: "Women's Watches", description: "Elegant timepieces with a distinctive feminine touch." },
  { slug: "smart", name: "Smart Watches", description: "Intelligent wearables that merge technology with style." },
  { slug: "sports", name: "Sports Watches", description: "Built to perform under pressure, on land and at sea." },
  { slug: "casual", name: "Casual Watches", description: "Effortless everyday companions for every occasion." },
  { slug: "automatic", name: "Automatic Watches", description: "Self-winding movements powered by your motion." },
  { slug: "chronograph", name: "Chronograph Watches", description: "Precision timing with stopwatch complications." },
  { slug: "limited", name: "Limited Edition", description: "Numbered pieces produced in strictly limited runs." },
];

type SeedProduct = {
  slug: string;
  name: string;
  brand: string;
  description: string;
  gender: "men" | "women" | "unisex";
  watchType: string;
  price: number;
  compareAt: number;
  stock: number;
  colors: { name: string; hex: string }[];
  sizes: string[];
  specs: { key: string; value: string }[];
  image: string;
  categories: string[];
  rating: number;
  reviewCount: number;
  sold: number;
  featured?: boolean;
  isNew?: boolean;
  best?: boolean;
  createdDaysAgo: number;
};

const PRODUCTS: SeedProduct[] = [
  {
    slug: "nocturne-obsidian-reserve",
    name: "Obsidian Reserve Automatic",
    brand: "Nocturne",
    description:
      "The Obsidian Reserve is the pinnacle of the Nocturne atelier — a hand-finished automatic housed in a mirror-polished case with an onyx-black sunburst dial. Each piece is individually numbered and accompanied by a certificate of provenance.",
    gender: "men",
    watchType: "dress",
    price: 189000,
    compareAt: 245000,
    stock: 6,
    colors: [
      { name: "Obsidian", hex: "#1a1a1c" },
      { name: "Champagne", hex: "#d9c08a" },
    ],
    sizes: ["38mm", "40mm"],
    specs: [
      { key: "Movement", value: "Automatic, Cal. NR-770" },
      { key: "Power reserve", value: "72 hours" },
      { key: "Case material", value: "316L stainless steel, polished" },
      { key: "Glass", value: "Sapphire crystal, AR coated" },
      { key: "Water resistance", value: "50 m" },
      { key: "Strap", value: "Hand-stitched alligator leather" },
    ],
    image: "/products/p-01.jpg",
    categories: ["luxury", "automatic", "limited"],
    rating: 4.9,
    reviewCount: 12,
    sold: 34,
    featured: true,
    best: true,
    createdDaysAgo: 60,
  },
  {
    slug: "meridian-abyss-diver-42",
    name: "Abyss Diver 42",
    brand: "Meridian",
    description:
      "Engineered for depth, the Abyss Diver 42 pairs a unidirectional ceramic bezel with a triple-sealed crown rated to 300 metres. Luminous markers stay legible in the darkest waters, while the brushed bracelet disappears under a wetsuit cuff.",
    gender: "men",
    watchType: "diver",
    price: 48900,
    compareAt: 65000,
    stock: 18,
    colors: [
      { name: "Onyx", hex: "#111113" },
      { name: "Steel", hex: "#c9ccd1" },
    ],
    sizes: ["40mm", "42mm"],
    specs: [
      { key: "Movement", value: "Automatic, Cal. M-24" },
      { key: "Water resistance", value: "300 m / 30 ATM" },
      { key: "Bezel", value: "Unidirectional ceramic, 120 clicks" },
      { key: "Lume", value: "Swiss Super-LumiNova BGW9" },
      { key: "Case", value: "Brushed & polished 316L steel" },
      { key: "Crystal", value: "Domed sapphire, inner AR" },
    ],
    image: "/products/p-02.jpg",
    categories: ["sports", "mens"],
    rating: 4.8,
    reviewCount: 26,
    sold: 89,
    best: true,
    createdDaysAgo: 90,
  },
  {
    slug: "cadence-chrono-classic",
    name: "Chronograph Classic",
    brand: "Cadence",
    description:
      "A modern interpretation of the mid-century racing chronograph. The contrasting tri-compax layout, tachymeter bezel and hand-finished leather strap make the Chronograph Classic equally at home on the circuit or in the boardroom.",
    gender: "men",
    watchType: "chronograph",
    price: 62000,
    compareAt: 82000,
    stock: 12,
    colors: [
      { name: "Espresso", hex: "#5b3a29" },
      { name: "Midnight", hex: "#1c2a44" },
    ],
    sizes: ["40mm", "42mm"],
    specs: [
      { key: "Movement", value: "Automatic chronograph, Cal. C-91" },
      { key: "Functions", value: "Hours, minutes, seconds, date, chronograph" },
      { key: "Case", value: "Polished stainless steel" },
      { key: "Dial", value: "Matte white with black sub-dials" },
      { key: "Strap", value: "Italian calfskin leather" },
      { key: "Water resistance", value: "100 m" },
    ],
    image: "/products/p-03.jpg",
    categories: ["chronograph", "mens"],
    rating: 4.7,
    reviewCount: 18,
    sold: 57,
    featured: true,
    createdDaysAgo: 45,
  },
  {
    slug: "lumiere-gala-gold",
    name: "Gala Gold 32",
    brand: "Lumière",
    description:
      "The Gala Gold 32 is evening wear for the wrist. A slim yellow-gold case frames a champagne sunburst dial set with applied baton indices, secured by a supple leather strap that sits flush against the skin.",
    gender: "women",
    watchType: "dress",
    price: 115000,
    compareAt: 145000,
    stock: 4,
    colors: [{ name: "Yellow Gold", hex: "#d4af37" }],
    sizes: ["28mm", "32mm"],
    specs: [
      { key: "Movement", value: "Swiss quartz, Cal. LQ-12" },
      { key: "Case", value: "18k gold-plated stainless steel" },
      { key: "Dial", value: "Champagne sunburst" },
      { key: "Glass", value: "Sapphire crystal" },
      { key: "Strap", value: "Genuine leather, gold buckle" },
      { key: "Water resistance", value: "30 m" },
    ],
    image: "/products/p-04.jpg",
    categories: ["luxury", "womens"],
    rating: 4.9,
    reviewCount: 21,
    sold: 41,
    featured: true,
    best: true,
    createdDaysAgo: 70,
  },
  {
    slug: "halo-pulse-pro",
    name: "Pulse Pro Smartwatch",
    brand: "Halo",
    description:
      "The Pulse Pro delivers flagship smartwatch capability inside a refined silhouette. Continuous heart-rate and sleep insights, dual-band GPS, an always-on AMOLED display and seven-day battery life — all under sapphire glass.",
    gender: "unisex",
    watchType: "smart",
    price: 29900,
    compareAt: 34900,
    stock: 30,
    colors: [
      { name: "Midnight", hex: "#16161a" },
      { name: "Frost", hex: "#e8e8ea" },
    ],
    sizes: ["41mm", "45mm"],
    specs: [
      { key: "Display", value: "1.43\" AMOLED, always-on" },
      { key: "Battery", value: "Up to 7 days" },
      { key: "Sensors", value: "Heart rate, SpO2, skin temp" },
      { key: "GPS", value: "Dual-band L1 + L5" },
      { key: "Water resistance", value: "50 m (5 ATM)" },
      { key: "Compatibility", value: "iOS & Android" },
    ],
    image: "/products/p-05.jpg",
    categories: ["smart"],
    rating: 4.5,
    reviewCount: 44,
    sold: 210,
    isNew: true,
    createdDaysAgo: 12,
  },
  {
    slug: "eclat-pearl-radiance",
    name: "Pearl Radiance",
    brand: "Éclat",
    description:
      "Mother-of-pearl catches the light from every angle on the Pearl Radiance, framed by a diamond-set bezel and a fluid silver bracelet. A timepiece that transitions seamlessly from daylight to candlelight.",
    gender: "women",
    watchType: "dress",
    price: 89000,
    compareAt: 112000,
    stock: 7,
    colors: [
      { name: "Pearl", hex: "#f2eef4" },
      { name: "Silver", hex: "#cfd2d6" },
    ],
    sizes: ["26mm", "30mm"],
    specs: [
      { key: "Movement", value: "Swiss quartz, Cal. EQ-8" },
      { key: "Dial", value: "Natural mother-of-pearl" },
      { key: "Bezel", value: "Brilliant-cut crystals" },
      { key: "Bracelet", value: "Stainless steel, deployant clasp" },
      { key: "Glass", value: "Sapphire crystal" },
      { key: "Water resistance", value: "50 m" },
    ],
    image: "/products/p-06.jpg",
    categories: ["luxury", "womens"],
    rating: 4.9,
    reviewCount: 15,
    sold: 38,
    best: true,
    createdDaysAgo: 55,
  },
  {
    slug: "meridian-cobalt-diver-38",
    name: "Cobalt Diver 38",
    brand: "Meridian",
    description:
      "A slightly leaner take on the Abyss platform, the Cobalt Diver 38 wraps a vivid navy sunburst dial around a 38 mm case — the ideal size for slimmer wrists without compromising on depth rating or legibility.",
    gender: "men",
    watchType: "diver",
    price: 44900,
    compareAt: 56000,
    stock: 14,
    colors: [
      { name: "Cobalt", hex: "#1d5fa8" },
      { name: "Steel", hex: "#c9ccd1" },
    ],
    sizes: ["36mm", "38mm"],
    specs: [
      { key: "Movement", value: "Automatic, Cal. M-18" },
      { key: "Water resistance", value: "200 m / 20 ATM" },
      { key: "Bezel", value: "Unidirectional ceramic" },
      { key: "Lume", value: "Super-LumiNova C3" },
      { key: "Case", value: "316L steel, 38 mm" },
      { key: "Strap", value: "Steel bracelet with ratchet clasp" },
    ],
    image: "/products/p-07.jpg",
    categories: ["sports", "mens"],
    rating: 4.6,
    reviewCount: 9,
    sold: 22,
    isNew: true,
    createdDaysAgo: 8,
  },
  {
    slug: "orion-heritage-1957",
    name: "Heritage 1957",
    brand: "Orion",
    description:
      "Faithful to the original 1957 archive piece, the Heritage pairs a domed cream dial with dauphine hands and a warm cognac strap. Underneath beats a modern automatic with a 40-hour reserve.",
    gender: "men",
    watchType: "classic",
    price: 37500,
    compareAt: 46000,
    stock: 11,
    colors: [
      { name: "Cognac", hex: "#8b5a2b" },
      { name: "Ivory", hex: "#efe6d5" },
    ],
    sizes: ["38mm", "40mm"],
    specs: [
      { key: "Movement", value: "Automatic, Cal. O-57" },
      { key: "Power reserve", value: "40 hours" },
      { key: "Dial", value: "Domed cream with applied indices" },
      { key: "Glass", value: "Domed Hesalite-style crystal" },
      { key: "Strap", value: "Vintage-grain leather" },
      { key: "Water resistance", value: "50 m" },
    ],
    image: "/products/p-08.jpg",
    categories: ["casual", "automatic", "mens"],
    rating: 4.8,
    reviewCount: 31,
    sold: 76,
    best: true,
    createdDaysAgo: 100,
  },
  {
    slug: "titan-retro-digital",
    name: "Retro Digital",
    brand: "Titan",
    description:
      "The watch that defined a decade, reissued with a modern module. Brushed steel case, positive LCD and a bracelet that captures the spirit of the eighties — with 10-year battery life and 100 m water resistance.",
    gender: "unisex",
    watchType: "digital",
    price: 12900,
    compareAt: 16900,
    stock: 45,
    colors: [
      { name: "Steel", hex: "#b9bdc4" },
      { name: "Graphite", hex: "#3a3d42" },
    ],
    sizes: ["34mm", "38mm"],
    specs: [
      { key: "Movement", value: "Digital quartz module" },
      { key: "Battery", value: "10-year battery life" },
      { key: "Case", value: "Brushed stainless steel" },
      { key: "Functions", value: "Time, date, alarm, stopwatch" },
      { key: "Glass", value: "Mineral crystal" },
      { key: "Water resistance", value: "100 m" },
    ],
    image: "/products/p-09.jpg",
    categories: ["casual", "sports"],
    rating: 4.4,
    reviewCount: 58,
    sold: 340,
    isNew: true,
    createdDaysAgo: 20,
  },
  {
    slug: "aether-minimal-38",
    name: "Minimal 38 Mesh",
    brand: "Aether",
    description:
      "Reduction to the essential. The Minimal 38 strips the watch back to a pristine white dial, razor-thin indices and a woven mesh bracelet that molds to the wrist — an exercise in quiet confidence.",
    gender: "unisex",
    watchType: "minimal",
    price: 25900,
    compareAt: 32000,
    stock: 22,
    colors: [
      { name: "Silver", hex: "#cfd2d6" },
      { name: "Ink", hex: "#1c1c1f" },
    ],
    sizes: ["36mm", "38mm"],
    specs: [
      { key: "Movement", value: "Quartz, Cal. A-38" },
      { key: "Case", value: "38 mm, 7.2 mm thick" },
      { key: "Dial", value: "Matte white, applied batons" },
      { key: "Bracelet", value: "Milanese mesh, sliding clasp" },
      { key: "Glass", value: "Sapphire crystal" },
      { key: "Water resistance", value: "30 m" },
    ],
    image: "/products/p-10.jpg",
    categories: ["automatic", "casual"],
    rating: 4.7,
    reviewCount: 23,
    sold: 64,
    featured: true,
    isNew: true,
    createdDaysAgo: 5,
  },
  {
    slug: "gala-silver-32",
    name: "Gala Silver 32",
    brand: "Lumière",
    description:
      "The Gala in cool sterling. This silver edition pairs a brushed steel case with a silver sunray dial and a black calf strap — understated evening elegance that goes with everything in the wardrobe.",
    gender: "women",
    watchType: "dress",
    price: 1050,
    compareAt: 1320,
    stock: 9,
    colors: [
      { name: "Sterling", hex: "#c0c4ca" },
      { name: "Onyx", hex: "#161616" },
    ],
    sizes: ["32mm"],
    specs: [
      { key: "Movement", value: "Swiss quartz" },
      { key: "Case", value: "32 mm brushed steel" },
      { key: "Glass", value: "Sapphire-coated crystal" },
      { key: "Water resistance", value: "50 m" },
      { key: "Strap", value: "Black calf leather" },
    ],
    image: "/products/p-11.jpg",
    categories: ["luxury", "womens"],
    rating: 5,
    reviewCount: 0,
    sold: 21,
    isNew: true,
    createdDaysAgo: 3,
  },
  {
    slug: "abyss-burgundy-diver-40",
    name: "Burgundy Diver 40",
    brand: "Meridian",
    description:
      "A deep bordeaux bezel and dial give this 200 m diver its own identity. The Burgundy Diver 40 is a limited colourway of the Abyss family — same tool-watch credentials, far more personality.",
    gender: "men",
    watchType: "diver",
    price: 545,
    compareAt: 680,
    stock: 11,
    colors: [
      { name: "Burgundy", hex: "#6b1f2a" },
      { name: "Onyx", hex: "#161616" },
    ],
    sizes: ["40mm"],
    specs: [
      { key: "Movement", value: "Automatic, 40 h reserve" },
      { key: "Case", value: "40 mm 316L steel" },
      { key: "Bezel", value: "Unidirectional, burgundy insert" },
      { key: "Water resistance", value: "200 m" },
      { key: "Bracelet", value: "Steel with ratcheting clasp" },
    ],
    image: "/products/p-12.jpg",
    categories: ["sports", "mens", "limited"],
    rating: 5,
    reviewCount: 0,
    sold: 27,
    best: true,
    createdDaysAgo: 12,
  },
  {
    slug: "cadence-chrono-petrol",
    name: "Chrono Petrol",
    brand: "Cadence",
    description:
      "A teal petrol strap against a crisp panda dial — the Chrono Petrol is our most expressive chronograph yet. Tachymeter bezel, three-register layout and a sapphire exhibition case back.",
    gender: "unisex",
    watchType: "chronograph",
    price: 685,
    compareAt: 895,
    stock: 8,
    colors: [
      { name: "Petrol", hex: "#1d5b66" },
      { name: "Steel", hex: "#b7bcc2" },
    ],
    sizes: ["39mm"],
    specs: [
      { key: "Movement", value: "Automatic chronograph" },
      { key: "Case", value: "39 mm polished steel" },
      { key: "Dial", value: "Panda with petrol accents" },
      { key: "Water resistance", value: "100 m" },
      { key: "Strap", value: "Petrol alligator-grain leather" },
    ],
    image: "/products/p-13.jpg",
    categories: ["chronograph", "luxury"],
    rating: 5,
    reviewCount: 0,
    sold: 18,
    isNew: true,
    createdDaysAgo: 4,
  },
  {
    slug: "heritage-rose-36",
    name: "Heritage Rose 36",
    brand: "Orion",
    description:
      "Warm rose gold over a champagne dial, finished on a rich oxblood strap. The Heritage Rose 36 is a dress watch with a romantic streak — equally at home at a gallery opening or a candlelit dinner.",
    gender: "women",
    watchType: "dress",
    price: 445,
    compareAt: 560,
    stock: 14,
    colors: [
      { name: "Rose", hex: "#b76e5a" },
      { name: "Oxblood", hex: "#7a2e24" },
    ],
    sizes: ["36mm"],
    specs: [
      { key: "Movement", value: "Japanese automatic" },
      { key: "Case", value: "36 mm rose-gold PVD" },
      { key: "Glass", value: "Domed sapphire-coated" },
      { key: "Water resistance", value: "30 m" },
      { key: "Strap", value: "Oxblood genuine leather" },
    ],
    image: "/products/p-14.jpg",
    categories: ["luxury", "womens"],
    rating: 4,
    reviewCount: 0,
    sold: 31,
    createdDaysAgo: 25,
  },
  {
    slug: "abyss-stealth-42",
    name: "Abyss Stealth 42",
    brand: "Meridian",
    description:
      "Everything the Abyss is, rendered in shadow. The Stealth edition trades polished highlights for a bead-blasted graphite case and a matte black dial — a diver built for those who prefer to go unnoticed.",
    gender: "men",
    watchType: "diver",
    price: 579,
    compareAt: 720,
    stock: 6,
    colors: [
      { name: "Graphite", hex: "#2f3336" },
      { name: "Onyx", hex: "#161616" },
    ],
    sizes: ["42mm"],
    specs: [
      { key: "Movement", value: "Automatic, 40 h reserve" },
      { key: "Case", value: "42 mm bead-blasted steel" },
      { key: "Bezel", value: "Unidirectional matte black" },
      { key: "Water resistance", value: "300 m" },
      { key: "Bracelet", value: "Graphite steel bracelet" },
    ],
    image: "/products/p-15.jpg",
    categories: ["sports", "mens"],
    rating: 5,
    reviewCount: 0,
    sold: 24,
    featured: true,
    createdDaysAgo: 9,
  },
  {
    slug: "titan-gunmetal-digital",
    name: "Retro Digital Gunmetal",
    brand: "Titan",
    description:
      "The beloved Retro Digital in a dark gunmetal finish. Lightweight, rugged and gloriously nostalgic — a desk diver for the wrist that never runs out of battery.",
    gender: "unisex",
    watchType: "digital",
    price: 169,
    compareAt: 210,
    stock: 32,
    colors: [
      { name: "Gunmetal", hex: "#4a4e54" },
      { name: "Onyx", hex: "#161616" },
    ],
    sizes: ["46mm"],
    specs: [
      { key: "Movement", value: "Quartz digital module" },
      { key: "Case", value: "46 mm resin, gunmetal ion plating" },
      { key: "Display", value: "LCD with backlight" },
      { key: "Water resistance", value: "100 m" },
      { key: "Battery", value: "CR2032, 10-year life" },
    ],
    image: "/products/p-16.jpg",
    categories: ["sports", "casual"],
    rating: 4,
    reviewCount: 0,
    sold: 58,
    isNew: true,
    createdDaysAgo: 2,
  },
];

export function runSeed(db: DB) {
  const tx = db.transaction(() => {
    // --- settings ---
    const setStmt = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
    for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) setStmt.run(k, v);

    // --- categories ---
    const catIds: Record<string, number> = {};
    const catStmt = db.prepare(
      "INSERT INTO categories (slug, name, description, sort_order) VALUES (?, ?, ?, ?)"
    );
    CATEGORIES.forEach((c, i) => {
      catIds[c.slug] = Number(catStmt.run(c.slug, c.name, c.description, i).lastInsertRowid);
    });

    // --- users ---
    const userStmt = db.prepare(
      `INSERT INTO users (email, password_hash, name, phone, role, avatar_color, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const adminHash = bcrypt.hashSync("Admin@1234", 10);
    const custHash = bcrypt.hashSync("Customer@123", 10);
    const adminId = Number(
      userStmt.run("admin@waleedwatches.com", adminHash, "Alexandra Reyes", "+1 (800) 555-0100", "admin", "#b08d57", ago(120)).lastInsertRowid
    );
    const customers = [
      { email: "sara.khan@example.com", name: "Sara Khan", phone: "+92 300 1234567", color: "#8a6d43", city: "Lahore", country: "Pakistan", line1: "24-B Gulberg III, Main Boulevard", postal: "54660" },
      { email: "james.wilson@example.com", name: "James Wilson", phone: "+1 (212) 555-0147", color: "#3f4a5a", city: "New York", country: "United States", line1: "118 West 72nd Street, Apt 4A", postal: "10023" },
      { email: "maria.lopez@example.com", name: "Maria Lopez", phone: "+34 611 223 344", color: "#7a5c6b", city: "Madrid", country: "Spain", line1: "Calle de Serrano 41, 3º B", postal: "28001" },
      { email: "omar.ali@example.com", name: "Omar Ali", phone: "+971 50 776 5544", color: "#4d6659", city: "Dubai", country: "United Arab Emirates", line1: "Al Wasl Road, Villa 12", postal: "" },
    ];
    const customerIds = customers.map(
      (c) =>
        Number(
          userStmt.run(c.email, custHash, c.name, c.phone, "customer", c.color, ago(80)).lastInsertRowid
        )
    );
    const addrStmt = db.prepare(
      `INSERT INTO addresses (user_id, label, full_name, phone, line1, city, postal_code, country, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
    );
    customers.forEach((c, i) =>
      addrStmt.run(customerIds[i], "Home", c.name, c.phone, c.line1, c.city, c.postal || null, c.country)
    );

    // --- products ---
    const prodStmt = db.prepare(
      `INSERT INTO products
       (slug, name, brand, description, gender, watch_type, price_cents, compare_at_cents, stock,
        low_stock_threshold, colors, sizes, specs, images, rating, review_count, sold_count,
        is_featured, is_new, is_best, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
    );
    const linkStmt = db.prepare(
      "INSERT INTO product_categories (product_id, category_id) VALUES (?, ?)"
    );
    const productIds: Record<string, number> = {};
    for (const p of PRODUCTS) {
      const created = ago(p.createdDaysAgo);
      const id = Number(
        prodStmt.run(
          p.slug, p.name, p.brand, p.description, p.gender, p.watchType, p.price, p.compareAt,
          p.stock, 5,
          JSON.stringify(p.colors), JSON.stringify(p.sizes), JSON.stringify(p.specs),
          JSON.stringify([p.image]), p.rating, p.reviewCount, p.sold,
          p.featured ? 1 : 0, p.isNew ? 1 : 0, p.best ? 1 : 0,
          created, created
        ).lastInsertRowid
      );
      productIds[p.slug] = id;
      for (const cat of p.categories) linkStmt.run(id, catIds[cat]);
    }

    // --- orders ---
    const orderStmt = db.prepare(
      `INSERT INTO orders
       (order_number, user_id, customer_name, customer_email, customer_phone, address_line1, city,
        postal_code, country, status, payment_method, payment_status, subtotal_cents, discount_cents,
        shipping_cents, tax_cents, total_cents, coupon_code, carrier, tracking_number, client_token,
        status_history, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const itemStmt = db.prepare(
      `INSERT INTO order_items
       (order_id, product_id, product_name, product_slug, product_image, brand, unit_price_cents,
        compare_at_cents, quantity, subtotal_cents, color, size)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    type Item = { slug: string; qty: number; color?: string; size?: string };
    type SeedOrder = {
      num: string;
      userId: number;
      idx: number;
      items: Item[];
      status: string;
      pay: "cod" | "bank_transfer";
      paid?: boolean;
      daysAgo: number;
      coupon?: string;
      discount?: number;
      carrier?: string;
      tracking?: string;
      notes?: string;
    };
    const addrOf = (i: number) => customers[i];
    const seedOrders: SeedOrder[] = [
      { num: "WS-20261128-K3M9", userId: customerIds[0], idx: 0, items: [{ slug: "meridian-abyss-diver-42", qty: 1, color: "Onyx", size: "42mm" }, { slug: "titan-retro-digital", qty: 1, color: "Steel" }], status: "delivered", pay: "cod", daysAgo: 28 },
      { num: "WS-20261124-Q7PL", userId: customerIds[1], idx: 1, items: [{ slug: "cadence-chrono-classic", qty: 1, color: "Espresso", size: "42mm" }], status: "delivered", pay: "bank_transfer", paid: true, daysAgo: 24, carrier: "FedEx", tracking: "7712 4408 9931" },
      { num: "WS-20261120-H2XR", userId: customerIds[2], idx: 2, items: [{ slug: "eclat-pearl-radiance", qty: 1, color: "Pearl", size: "26mm" }], status: "delivered", pay: "cod", daysAgo: 20 },
      { num: "WS-20261116-V5NB", userId: customerIds[3], idx: 3, items: [{ slug: "halo-pulse-pro", qty: 2, color: "Midnight", size: "45mm" }], status: "shipped", pay: "bank_transfer", paid: true, daysAgo: 16, carrier: "DHL", tracking: "JD0145529833" },
      { num: "WS-20261112-T8WC", userId: customerIds[0], idx: 0, items: [{ slug: "orion-heritage-1957", qty: 1, color: "Cognac", size: "40mm" }], status: "shipped", pay: "cod", daysAgo: 12, carrier: "FedEx", tracking: "7712 9921 4410" },
      { num: "WS-20261108-R4JD", userId: customerIds[1], idx: 1, items: [{ slug: "aether-minimal-38", qty: 1, color: "Ink", size: "38mm" }, { slug: "titan-retro-digital", qty: 1, color: "Graphite" }], status: "processing", pay: "cod", daysAgo: 8, notes: "Please gift-wrap both items." },
      { num: "WS-20261105-M6YT", userId: customerIds[2], idx: 2, items: [{ slug: "lumiere-gala-gold", qty: 1, color: "Yellow Gold", size: "32mm" }], status: "confirmed", pay: "bank_transfer", paid: true, daysAgo: 5 },
      { num: "WS-20261103-B1QZ", userId: customerIds[3], idx: 3, items: [{ slug: "meridian-cobalt-diver-38", qty: 1, color: "Cobalt", size: "38mm" }, { slug: "orion-heritage-1957", qty: 1, color: "Ivory", size: "38mm" }], status: "pending", pay: "cod", daysAgo: 3, coupon: "WELCOME10", discount: 8240 },
      { num: "WS-20261101-F9SA", userId: customerIds[0], idx: 0, items: [{ slug: "nocturne-obsidian-reserve", qty: 1, color: "Obsidian", size: "40mm" }], status: "pending", pay: "bank_transfer", daysAgo: 1, notes: "Wire transfer initiated this morning." },
      { num: "WS-20261028-C3WE", userId: customerIds[1], idx: 1, items: [{ slug: "titan-retro-digital", qty: 3, color: "Steel" }], status: "cancelled", pay: "cod", daysAgo: 32 },
    ];

    for (const o of seedOrders) {
      const a = addrOf(o.idx);
      const created = ago(o.daysAgo);
      const itemsDetail = o.items.map((it) => {
        const p = PRODUCTS.find((x) => x.slug === it.slug)!;
        return { ...it, p };
      });
      const subtotal = itemsDetail.reduce((s, it) => s + it.p.price * it.qty, 0);
      const discount = o.discount ?? 0;
      const afterDiscount = subtotal - discount;
      const shipping = afterDiscount >= 50000 ? 0 : 1500;
      const tax = Math.round(afterDiscount * 0.05);
      const total = afterDiscount + shipping + tax;

      const flow: string[] =
        o.status === "cancelled"
          ? ["pending", "cancelled"]
          : o.status === "pending"
            ? ["pending"]
            : [
                "pending",
                "confirmed",
                ...(o.status === "processing" || o.status === "shipped" || o.status === "delivered" ? ["processing"] : []),
                ...(o.status === "shipped" || o.status === "delivered" ? ["shipped"] : []),
                ...(o.status === "delivered" ? ["delivered"] : []),
              ];
      const history = flow.map((s, i) => ({
        status: s,
        at: ago(Math.max(0, o.daysAgo - i * 2)),
        note: s === "cancelled" ? "Customer requested cancellation" : undefined,
      }));

      const orderId = Number(
        orderStmt.run(
          o.num, o.userId, customers[o.idx].name, customers[o.idx].email, customers[o.idx].phone,
          a.line1, a.city, a.postal || null, a.country, o.status, o.pay,
          o.paid ? "paid" : o.status === "delivered" && o.pay === "cod" ? "paid" : "unpaid",
          subtotal, discount, shipping, tax, total, o.coupon ?? null,
          o.carrier ?? null, o.tracking ?? null,
          `seed_${o.num}`, JSON.stringify(history), created, created
        ).lastInsertRowid
      );
      for (const it of itemsDetail) {
        itemStmt.run(
          orderId, productIds[it.slug], it.p.name, it.p.slug, it.p.image, it.p.brand,
          it.p.price, it.p.compareAt, it.qty, it.p.price * it.qty, it.color ?? null, it.size ?? null
        );
      }
    }
    // curated sold counts
    for (const p of PRODUCTS) {
      db.prepare("UPDATE products SET sold_count = ? WHERE id = ?").run(p.sold, productIds[p.slug]);
    }

    // --- reviews ---
    const revStmt = db.prepare(
      `INSERT OR IGNORE INTO reviews (product_id, user_id, order_id, rating, title, body, is_verified, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const reviewRows: [string, number, number | null, number, string, string, number, number][] = [
      ["meridian-abyss-diver-42", 0, 1, 5, "Absolute tool-watch perfection", "Wore it on a week-long dive trip — legible, bombproof, and the finishing punches far above its price.", 1, 25],
      ["meridian-abyss-diver-42", 1, 2, 5, "My daily driver", "The ceramic bezel action is incredibly satisfying. Sizing was easy with the micro-adjust clasp.", 1, 18],
      ["meridian-abyss-diver-42", 3, 4, 4, "Great value", "Only wish the lume lasted a bit longer, otherwise flawless for the money.", 1, 10],
      ["cadence-chrono-classic", 1, 2, 5, "Boardroom to weekend", "The white dial with black sub-dials is timeless. Pushers have a crisp, mechanical feel.", 1, 20],
      ["cadence-chrono-classic", 2, 3, 4, "Beautiful piece", "Strap quality is superb. Had to adjust the length but the buckle is solid.", 0, 40],
      ["lumiere-gala-gold", 2, 3, 5, "She absolutely loves it", "Bought as an anniversary gift — the champagne dial catches light beautifully.", 1, 17],
      ["lumiere-gala-gold", 0, null, 5, "Elegant beyond words", "Slim, refined and comfortable. Exactly what a dress watch should be.", 0, 30],
      ["halo-pulse-pro", 3, 4, 5, "Smartwatch that looks like a watch", "Finally a wearable I don't mind wearing with a suit. Battery easily lasts a week.", 1, 9],
      ["halo-pulse-pro", 1, null, 4, "Solid fitness companion", "GPS lock is fast and sleep tracking feels accurate. Wish third-party apps were richer.", 0, 6],
      ["eclat-pearl-radiance", 2, 3, 5, "Gorgeous in person", "The mother-of-pearl dial has so much depth in daylight. Bracelet feels premium.", 1, 15],
      ["orion-heritage-1957", 0, 5, 5, "Archive done right", "The domed crystal and cream dial feel genuinely vintage without feeling fragile.", 1, 11],
      ["orion-heritage-1957", 1, 6, 4, "Charming everyday watch", "Comfortable strap, accurate movement. The lume is modest but this isn't a tool watch.", 1, 7],
      ["titan-retro-digital", 3, null, 5, "Pure nostalgia", "Replaced my old one from school days. Keeps perfect time and the bracelet feels sturdy.", 0, 22],
      ["titan-retro-digital", 2, null, 4, "Fun and affordable", "Wears a bit large on my wrist but I love the retro look.", 0, 13],
      ["aether-minimal-38", 1, 6, 5, "Quiet luxury", "The mesh bracelet is incredibly comfortable. Strangers ask about it constantly.", 1, 4],
      ["nocturne-obsidian-reserve", 0, 9, 5, "Worth every penny", "The hand-finishing on the movement is mesmerising through the display caseback.", 1, 1],
      ["gala-silver-32", 4, null, 5, "Perfect evening watch", "Slim, light and the silver dial goes with literally everything. Received countless compliments at a wedding.", 0, 2],
      ["abyss-burgundy-diver-40", 0, null, 5, "The colour is stunning", "Photos do not do the bordeaux justice — it shifts from maroon to almost black depending on the light.", 0, 5],
      ["cadence-chrono-petrol", 1, null, 5, "Gets compliments daily", "The petrol strap against the panda dial is such a good combination. Pushers feel crisp.", 0, 3],
      ["heritage-rose-36", 4, null, 4, "Beautiful, strap needed breaking in", "Gorgeous warm tone on the case. The oxblood strap was stiff for the first week but softened nicely.", 0, 8],
      ["abyss-stealth-42", 3, null, 5, "Tough as nails", "Bead-blasted finish hides scratches and the matte dial is perfectly legible. Exactly what I wanted.", 0, 6],
      ["titan-gunmetal-digital", 2, null, 4, "Great daily beater", "Wears a bit large but I love the retro look. Battery should outlive me.", 0, 1],
    ];
    for (const [slug, cIdx, orderId, rating, title, body, verified, d] of reviewRows) {
      revStmt.run(productIds[slug], customerIds[cIdx], orderId, rating, title, body, verified, ago(d));
    }
    // recompute ratings
    db.prepare(
      `UPDATE products SET
         rating = COALESCE((SELECT ROUND(AVG(rating), 1) FROM reviews r WHERE r.product_id = products.id AND r.is_approved = 1), 0),
         review_count = (SELECT COUNT(*) FROM reviews r WHERE r.product_id = products.id AND r.is_approved = 1)
       WHERE id IS NOT NULL`
    ).run();

    // --- coupons ---
    const couponStmt = db.prepare(
      `INSERT INTO coupons (code, type, value, min_subtotal_cents, starts_at, ends_at, usage_limit, used_count, is_active, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    );
    couponStmt.run("WELCOME10", "percent", 10, 10000, null, null, 1000, 14, "10% off your first order over $100");
    couponStmt.run("LUXE200", "fixed", 20000, 150000, null, ago(-60), 100, 6, "$200 off orders above $1,500");
    couponStmt.run("FLASH25", "percent", 25, 50000, ago(2), ago(-3), 50, 12, "Flash sale — 25% off selected pieces");

    // --- banners ---
    const bannerStmt = db.prepare(
      `INSERT INTO banners (title, subtitle, image_url, link_url, position, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`
    );
    bannerStmt.run("Mid-Season Privilege", "Up to 30% off selected chronographs — this week only", "/products/p-03.jpg", "/shop?category=chronograph", "promo", 0);
    bannerStmt.run("The Diver's Edit", "Instruments engineered for the deep", "/products/p-02.jpg", "/shop?category=sports", "collection", 1);
    bannerStmt.run("For Her", "Timepieces of rare elegance", "/products/p-06.jpg", "/shop?category=womens", "collection", 2);

    // --- testimonials ---
    const testStmt = db.prepare(
      `INSERT INTO testimonials (name, role, quote, rating, sort_order, is_active)
       VALUES (?, ?, ?, ?, ?, 1)`
    );
    testStmt.run("Sarah Whitfield", "Collector, London", "The packaging, the finishing, the attention to detail — Waleed Watches delivers an experience that rivals houses ten times the price.", 5, 0);
    testStmt.run("Daniel Okonkwo", "Engineer, Lagos", "I ordered on Monday and my Abyss Diver arrived Thursday. The team even called to confirm sizing. Impeccable service.", 5, 1);
    testStmt.run("Priya Raman", "Architect, Dubai", "My Pearl Radiance gets complimented every single day. The mother-of-pearl dial is even more beautiful in person.", 5, 2);
    testStmt.run("Marcus Keller", "Photographer, Berlin", "The Heritage 1957 has become my signature piece. Understained, accurate, and it ages beautifully.", 4, 3);

    // --- newsletter / contact / notifications ---
    const nlStmt = db.prepare("INSERT OR IGNORE INTO newsletter (email, source, created_at) VALUES (?, ?, ?)");
    nlStmt.run("amelie.roux@example.com", "footer", ago(12));
    nlStmt.run("tom.hargreaves@example.com", "footer", ago(6));
    nlStmt.run("yuki.tanaka@example.com", "popup", ago(2));

    const contactStmt = db.prepare(
      `INSERT INTO contact_messages (name, email, phone, subject, message, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?)`
    );
    contactStmt.run("Hassan Raza", "hassan.raza@example.com", "+92 321 555 0192", "Bracelet sizing question", "Hi — does the Abyss Diver bracelet come with extra links for a larger wrist? My circumference is about 19.5 cm.", ago(2));

    const notifStmt = db.prepare(
      `INSERT INTO notifications (user_id, type, title, body, link, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?)`
    );
    notifStmt.run(null, "new_order", "New order WS-20261101-F9SA", "Omar Ali placed a $2,084 order (bank transfer).", "/admin/orders", ago(1));
    notifStmt.run(null, "new_order", "New order WS-20261103-B1QZ", "Omar Ali placed an order with coupon WELCOME10.", "/admin/orders", ago(3));
    notifStmt.run(null, "stock_alert", "Low stock: Gala Gold 32", "Only 4 units remaining — consider restocking.", "/admin/products", ago(2));
    notifStmt.run(null, "contact", "New contact message", "Hassan Raza asked about bracelet sizing.", "/admin/content", ago(2));
    notifStmt.run(customerIds[0], "order_update", "Order delivered", "Your order WS-20261128-K3M9 has been delivered. We hope you enjoy it.", "/account/orders", ago(25));
    notifStmt.run(customerIds[3], "order_update", "Order shipped", "Your order WS-20261116-V5NB is on its way (DHL JD0145529833).", "/account/orders", ago(14));
  });

  tx();
}
