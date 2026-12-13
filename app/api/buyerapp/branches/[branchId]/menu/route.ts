import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { average, isUuid, visibleHotel } from "@/lib/discovery";

// ✅ Disable Next.js route caching — otherwise edits to `select` don't reach mobile
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ branchId: string }> },
) {
  const { branchId } = await params;
  const branch = isUuid(branchId)
    ? await prisma.branches.findFirst({
        where: { id: branchId, status: "active", hotels: visibleHotel() },
        select: { hotel_id: true },
      })
    : null;
  if (!branch) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const rows = await prisma.menu_items.findMany({
    where: {
      hotel_id: branch.hotel_id,
      is_available: { not: false },
      branch_items: { none: { branch_id: branchId, is_available: false } },
    },
    select: {
      id: true,
      name: true,
      description: true,
      image_url: true,
      base_price: true,

      // ✅ item's own menu_categories (NOT product_category)
      category_id: true,
      menu_categories: { select: { id: true, name: true } },

      branch_items: {
        where: { branch_id: branchId },
        select: { price_override: true },
      },
    },
    orderBy: [{ sort_order: "asc" }, { name: "asc" }],
  });

  const ratings = await prisma.reviews.groupBy({
    by: ["menu_item_id"],
    where: { branch_id: branchId },
    _sum: { rating: true },
    _count: { rating: true },
  });
  const byItem = new Map(ratings.map((r) => [r.menu_item_id, r]));

  return NextResponse.json({
    items: rows.map((i) => {
      const r = byItem.get(i.id);
      return {
        id: i.id,
        name: i.name,
        note: i.description,
        image: i.image_url,
        price: Number(i.branch_items[0]?.price_override ?? i.base_price),
        rating: r ? average(r._sum.rating ?? 0, r._count.rating) : null,

        // ✅ category is now sent for every item
        category: i.menu_categories
          ? { id: i.menu_categories.id, name: i.menu_categories.name }
          : null,
        category_id: i.category_id,
      };
    }),
  });
}
