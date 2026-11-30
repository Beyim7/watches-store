import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  email: z.email("Enter a valid email address").toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(25)
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export const loginSchema = z.object({
  email: z.email("Enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(30).default("Home"),
  fullName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(7).max(25),
  line1: z.string().trim().min(3).max(160),
  line2: z.string().trim().max(160).optional().or(z.literal("").transform(() => undefined)),
  city: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().max(20).optional().or(z.literal("").transform(() => undefined)),
  country: z.string().trim().min(2).max(80),
  isDefault: z.boolean().optional(),
});

export const checkoutSchema = z.object({
  clientToken: z.string().min(8).max(64),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(20),
        color: z.string().max(60).optional(),
        size: z.string().max(60).optional(),
      })
    )
    .min(1, "Your cart is empty")
    .max(50),
  couponCode: z.string().trim().max(40).optional(),
  customer: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.email("Enter a valid email address").toLowerCase(),
    phone: z.string().trim().min(7).max(25),
  }),
  address: z.object({
    line1: z.string().trim().min(3).max(160),
    line2: z.string().trim().max(160).optional(),
    city: z.string().trim().min(2).max(80),
    postalCode: z.string().trim().max(20).optional(),
    country: z.string().trim().min(2).max(80),
  }),
  paymentMethod: z.enum(["cod", "bank_transfer"]),
  notes: z.string().trim().max(500).optional(),
});

export const reviewSchema = z.object({
  productId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(100),
  body: z.string().trim().min(10, "Please write at least 10 characters").max(2000),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().max(25).optional(),
});

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(100),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email("Enter a valid email address").toLowerCase(),
  phone: z.string().trim().max(25).optional(),
  subject: z.string().trim().min(2).max(140),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(4000),
});

export const newsletterSchema = z.object({
  email: z.email("Enter a valid email address").toLowerCase(),
});

/* ------------------------------- admin ------------------------------- */

const colorSchema = z.object({
  name: z.string().trim().min(1).max(40),
  hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex color like #1a1a1c"),
});

const specSchema = z.object({
  key: z.string().trim().min(1).max(60),
  value: z.string().trim().min(1).max(200),
});

export const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  brand: z.string().trim().min(1).max(60),
  description: z.string().trim().min(10).max(5000),
  gender: z.enum(["men", "women", "unisex"]),
  watchType: z.string().trim().min(1).max(40),
  priceCents: z.number().int().positive(),
  compareAtCents: z.number().int().positive().nullable().optional(),
  stock: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  colors: z.array(colorSchema).max(8).default([]),
  sizes: z.array(z.string().trim().min(1).max(30)).max(8).default([]),
  specs: z.array(specSchema).max(30).default([]),
  images: z.array(z.string().trim().min(1).max(500)).max(8).default([]),
  categoryIds: z.array(z.number().int().positive()).max(9).default([]),
  isFeatured: z.boolean().default(false),
  isNew: z.boolean().default(false),
  isBest: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers and dashes only"),
  description: z.string().trim().max(300).optional().or(z.literal("").transform(() => undefined)),
  imageUrl: z.string().trim().max(500).optional().or(z.literal("").transform(() => undefined)),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[A-Za-z0-9_-]+$/, "Uppercase letters and numbers only"),
  type: z.enum(["percent", "fixed"]),
  value: z.number().int().positive(),
  minSubtotalCents: z.number().int().min(0).default(0),
  startsAt: z.string().optional().or(z.literal("").transform(() => undefined)),
  endsAt: z.string().optional().or(z.literal("").transform(() => undefined)),
  usageLimit: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().default(true),
  description: z.string().trim().max(200).default(""),
});

export const bannerSchema = z.object({
  title: z.string().trim().min(2).max(100),
  subtitle: z.string().trim().max(200).default(""),
  imageUrl: z.string().trim().max(500).default(""),
  linkUrl: z.string().trim().max(300).default("/shop"),
  position: z.enum(["promo", "collection"]).default("promo"),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export const testimonialSchema = z.object({
  name: z.string().trim().min(2).max(80),
  role: z.string().trim().max(80).default(""),
  quote: z.string().trim().min(10).max(500),
  rating: z.number().int().min(1).max(5).default(5),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
});

export const orderStatusSchema = z.object({
  status: z.enum(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "rejected"]),
  note: z.string().trim().max(300).optional(),
  carrier: z.string().trim().max(60).optional(),
  trackingNumber: z.string().trim().max(60).optional(),
  paymentStatus: z.enum(["unpaid", "paid"]).optional(),
});

export const settingsSchema = z.record(z.string(), z.string());

export const adminPasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(100),
});
