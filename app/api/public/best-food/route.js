import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { visibleHotel } from "@/lib/shop";

// GET /api/public/best-food?q=kabuli
export async function GET(request) {
  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 50);
  const ratings = await prisma.reviews.groupBy({
    by: ["menu_item_id"],
    _avg: { rating: true },
    orderBy: { _avg: { rating: "desc" } },
    take: 200,
  });
  const score = new Map(ratings.map((r) => [r.menu_item_id, r._avg.rating]));

  const items = await prisma.menu_items.findMany({
    where: {
      is_online: true,
      is_available: true,
      product_kind: { not: "ingredient" },
      hotels: { ...visibleHotel(), branches: { some: { status: "active" } } },
      ...(q ? { name: { contains: q, mode: "insensitive" } }
        : score.size ? { id: { in: [...score.keys()] } } : {}),
    },
    include: { hotels: { select: { name: true } } },
    take: 200,
  });

  const foods = items
    .map((i) => ({
      id: i.id, name: i.name, image: i.image_url, price: Number(i.base_price),
      businessId: i.hotel_id, business: i.hotels.name, rating: score.get(i.id) ?? null,
    }))
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 50);

  return NextResponse.json({ foods });
}
