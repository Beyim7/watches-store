import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";

export default function NewProductPage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1 text-xs font-semibold text-muted transition hover:text-gold"
        >
          <ChevronLeft size={14} /> Back to products
        </Link>
        <h1 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">Add new product</h1>
        <p className="mt-1 text-sm text-muted">It appears on the storefront the moment you save.</p>
      </div>
      <ProductForm />
    </div>
  );
}
