import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/buyerapp/best-food?q=kabuli
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") || "").trim().slice(0, 50);
  // Same visibility rules as the branch menu route
  const listed = {
    is_online: true,
    is_available: true,
    branches: { OR: [{ status: "active" }, { status: null }], hotels: { is_online: true } },
  };

  const ratings = await prisma.reviews.groupBy({
    by: ["menu_item_id"],
    _avg: { rating: true },
    orderBy: { _avg: { rating: "desc" } },
    take: 200,
  });
  const score = new Map(ratings.map((r) => [r.menu_item_id, r._avg.rating]));

  const rows = await prisma.menu_items.findMany({
    where: {
      branch_items: { some: listed },
      ...(q ? { name: { contains: q, mode: "insensitive" as const } }
        : score.size ? { id: { in: [...score.keys()] } } : {}),
    },
    select: {
      id: true, name: true, image_url: true, base_price: true, hotel_id: true,
      hotels: { select: { name: true } },
      branch_items: { where: listed, take: 1, select: { branch_id: true, price_override: true } },
    },
    take: 200,
  });

  const foods = rows
    .map((i) => ({
      id: i.id,
      name: i.name,
      image_url: i.image_url,
      price: Number(i.branch_items[0]?.price_override ?? i.base_price),
      hotel_id: i.hotel_id,
      hotel_name: i.hotels.name,
      branch_id: i.branch_items[0]?.branch_id,
      rating: score.get(i.id) ?? null,
    }))
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 50);

  return NextResponse.json({ foods });
}
