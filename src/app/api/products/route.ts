import { NextRequest } from "next/server";
import { getBrands, getPriceRange, getProductColors, getProducts, getWatchTypes, type ProductFilters } from "@/lib/products";
import { json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const num = (key: string) => {
    const v = sp.get(key);
    if (v == null || v === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };

  const filters: ProductFilters = {
    q: sp.get("q") ?? undefined,
    brand: sp.get("brand") ?? undefined,
    category: sp.get("category") ?? undefined,
    gender: sp.get("gender") ?? undefined,
    type: sp.get("type") ?? undefined,
    color: sp.get("color") ?? undefined,
    minPrice: num("minPrice"),
    maxPrice: num("maxPrice"),
    inStock: sp.get("inStock") === "1" || sp.get("inStock") === "true",
    minRating: num("minRating"),
    sort: (sp.get("sort") as ProductFilters["sort"]) ?? "newest",
    page: num("page") ?? 1,
    limit: num("limit") ?? 12,
    flag: (sp.get("flag") as ProductFilters["flag"]) ?? undefined,
    activeOnly: sp.get("includeInactive") !== "1",
  };

  const idsParam = sp.get("ids");
  if (idsParam) {
    filters.ids = idsParam
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0)
      .slice(0, 24);
    if (!filters.ids.length) delete filters.ids;
  }

  const result = getProducts(filters);

  return json({
    ...result,
    filters: {
      brands: getBrands(),
      types: getWatchTypes(),
      colors: getProductColors(),
      priceRange: getPriceRange(),
    },
  });
}
