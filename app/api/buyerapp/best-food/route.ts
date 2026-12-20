// Save as: app/api/buyerapp/best-food/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { visibleHotel } from "@/lib/discovery";

export const dynamic = "force-dynamic";

// GET /api/buyerapp/best-food?q=kabuli
export async function GET(request: Request) {
  try {
    const q = (new URL(request.url).searchParams.get("q") || "")
      .trim()
      .slice(0, 50);

    // Must match branches/[branchId]/menu/route.ts
    const listed = {
      is_online: true,
      is_available: true,
      branches: { status: "active", hotels: visibleHotel() },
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
        is_available: { not: false },
        branch_items: { some: listed },
        ...(q
          ? { name: { contains: q, mode: "insensitive" as const } }
          : score.size
            ? { id: { in: [...score.keys()] } }
            : {}),
      },
      select: {
        id: true,
        name: true,
        image_url: true,
        base_price: true,
        hotel_id: true,
        hotels: { select: { name: true } },
        branch_items: {
          where: listed,
          select: {
            branch_id: true,
            price_override: true,
            branches: {
              select: {
                hotel_id: true,
                name: true,
                address: true,
                city: true,
                phone: true,
                latitude: true,
                longitude: true,
                opening_time: true,
                closing_time: true,
                timezone: true,
                status: true,
              },
            },
          },
        },
      },
      take: 200,
    });

    const foods = rows
      .map((i) => {
        // only branches of the SAME hotel, or the menu won't contain the item
        const same = i.branch_items.filter(
          (b) => b.branches?.hotel_id === i.hotel_id,
        );
        if (!same.length) return null;
        const detail = (bi: (typeof same)[number]) => ({
          id: bi.branch_id,
          name: bi.branches.name,
          address: bi.branches.address,
          city: bi.branches.city,
          phone: bi.branches.phone,
          latitude: bi.branches.latitude,
          longitude: bi.branches.longitude,
          opening_time: bi.branches.opening_time,
          closing_time: bi.branches.closing_time,
          timezone: bi.branches.timezone,
          status: bi.branches.status,
          price: Number(bi.price_override ?? i.base_price),
        });
        const first = same[0];
        return {
          id: i.id,
          name: i.name,
          image_url: i.image_url,
          price: Number(first.price_override ?? i.base_price),
          hotel_id: i.hotel_id,
          hotel_name: i.hotels?.name ?? "",
          branch_id: first.branch_id,
          rating: score.get(i.id) ?? null,
          branch: detail(first), // default branch
          branches: same.map(detail), // every branch that sells it
        };
      })
      .filter((f): f is NonNullable<typeof f> => f !== null)
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
      .slice(0, 50);

    return NextResponse.json({ foods });
  } catch (err: any) {
    console.error("best-food failed:", err);
    return NextResponse.json(
      { error: String(err?.message || err).slice(0, 500) },
      { status: 500 },
    );
  }
}
