// app/api/buyerapp/reviews/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthBuyer } from "@/lib/buyer-auth";

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

// Paid orders of this buyer, with the items that still need a review
export async function GET(req: Request) {
  const buyerId = (await getAuthBuyer(req))?.id;
  if (!buyerId) return fail("LOGIN_REQUIRED", 401);

  const orders = await prisma.orders.findMany({
    where: { buyer_id: buyerId, payment_status: "paid" },
    orderBy: { created_at: "desc" },
    take: 100,
    select: {
      id: true,
      order_items: {
        select: {
          menu_item_id: true,
          menu_items: { select: { name: true, image_url: true } },
        },
      },
      reviews: { where: { buyer_id: buyerId }, select: { menu_item_id: true } },
    },
  });

  const pending: Record<string, unknown[]> = {};
  for (const order of orders) {
    const seen = new Set(order.reviews.map((r) => r.menu_item_id));
    const items = [];
    for (const i of order.order_items) {
      if (seen.has(i.menu_item_id)) continue;
      seen.add(i.menu_item_id);
      items.push({ menu_item_id: i.menu_item_id, ...i.menu_items });
    }
    if (items.length) pending[order.id] = items;
  }
  return NextResponse.json({ pending });
}

// Body: { order_id, reviews: [{ menu_item_id, rating, comment }] }
export async function POST(req: Request) {
  const buyerId = (await getAuthBuyer(req))?.id;
  if (!buyerId) return fail("LOGIN_REQUIRED", 401);

  const body = await req.json().catch(() => null);
  const orderId = body?.order_id;
  const list = body?.reviews;
  const uuid = /^[0-9a-f-]{36}$/i;
  const valid =
    typeof orderId === "string" &&
    uuid.test(orderId) &&
    Array.isArray(list) &&
    list.length > 0 &&
    list.length <= 100 &&
    list.every(
      (r) =>
        typeof r?.menu_item_id === "string" &&
        Number.isInteger(r.rating) &&
        r.rating >= 1 &&
        r.rating <= 5,
    );
  if (!valid) return fail("INVALID_REVIEW", 400);

  // Only the buyer's own paid order can be reviewed
  const order = await prisma.orders.findFirst({
    where: { id: orderId, buyer_id: buyerId, payment_status: "paid" },
    select: {
      branch_id: true,
      order_items: { select: { menu_item_id: true } },
    },
  });
  if (!order) return fail("ORDER_NOT_FOUND", 404);
  const ordered = new Set(order.order_items.map((i) => i.menu_item_id));

  const saved = await prisma.$transaction(
    async (db) => {
      const old = await db.reviews.findMany({
        where: { order_id: orderId, buyer_id: buyerId },
        select: { menu_item_id: true },
      });
      const done = new Set(old.map((r) => r.menu_item_id));
      const data = [];
      for (const r of list) {
        if (!ordered.has(r.menu_item_id) || done.has(r.menu_item_id)) continue;
        done.add(r.menu_item_id); // one review per item per order
        data.push({
          menu_item_id: r.menu_item_id,
          branch_id: order.branch_id,
          order_id: orderId,
          buyer_id: buyerId,
          rating: r.rating,
          comment:
            String(r.comment ?? "")
              .trim()
              .slice(0, 500) || null,
        });
      }
      if (data.length) await db.reviews.createMany({ data });
      return data.length;
    },
    { isolationLevel: "Serializable" },
  );

  return NextResponse.json({ saved });
}
