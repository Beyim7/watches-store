import { notFound } from "next/navigation";
import type { Metadata } from "next";
import db from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getProductBySlug, getRelatedProducts } from "@/lib/products";
import { formatDate } from "@/lib/format";
import { ProductView } from "@/components/product-view";
import { RecentlyViewed } from "@/components/recently-viewed";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return {
    title: `${product.brand} ${product.name}`,
    description: product.description.slice(0, 155),
    openGraph: {
      title: `${product.brand} ${product.name} | Waleed Watches`,
      description: product.description.slice(0, 155),
      images: product.images[0] ? [{ url: product.images[0] }] : [],
    },
  };
}

export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const session = await getSession();
  const isCustomer = session?.role === "customer";
  const userId = isCustomer ? Number(session!.sub) : null;

  const reviewRows = db
    .prepare(
      `SELECT r.id, r.rating, r.title, r.body, r.is_verified, r.created_at,
              u.name AS user_name, u.avatar_color
         FROM reviews r JOIN users u ON u.id = r.user_id
        WHERE r.product_id = ? AND r.is_approved = 1
        ORDER BY r.created_at DESC LIMIT 50`
    )
    .all(product.id) as {
    id: number;
    rating: number;
    title: string;
    body: string;
    is_verified: number;
    created_at: string;
    user_name: string;
    avatar_color: string;
  }[];

  const userReviewed = userId
    ? !!db.prepare("SELECT id FROM reviews WHERE product_id = ? AND user_id = ?").get(product.id, userId)
    : false;

  const reviews = reviewRows.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    body: r.body,
    isVerified: !!r.is_verified,
    createdAt: formatDate(r.created_at),
    author: r.user_name,
    avatarColor: r.avatar_color,
  }));

  const related = getRelatedProducts(product, 4);
  const category = product.categories[0];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${product.brand} ${product.name}`,
    sku: product.slug,
    brand: { "@type": "Brand", name: product.brand },
    description: product.description,
    image: product.images,
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      price: (product.priceCents / 100).toFixed(2),
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    aggregateRating:
      product.reviewCount > 0
        ? { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount }
        : undefined,
  };

  return (
    <div className="pb-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductView
        product={product}
        reviews={reviews}
        related={related}
        canReview={isCustomer && !userReviewed}
        signedIn={isCustomer}
        categoryName={category?.name ?? "All watches"}
        categorySlug={category?.slug}
      />
      <RecentlyViewed excludeSlug={product.slug} />
    </div>
  );
}
