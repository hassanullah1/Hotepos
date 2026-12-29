// app/api/buyerapp/orders/history/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthBuyer } from "@/lib/buyer-auth";

export async function GET(request: Request) {
  const auth = await getAuthBuyer(request);
  if (!auth)
    return NextResponse.json({ error: "LOGIN_REQUIRED" }, { status: 401 });

  const rows = await prisma.orders.findMany({
    where: { buyer_id: auth.id }, // only this buyer's orders
    orderBy: { created_at: "desc" },
    take: 30,
    select: {
      id: true,
      order_number: true,
      order_type: true,
      status: true,
      payment_status: true,
      payment_reference: true,
      public_token: true,
      total_amount: true,
      created_at: true,
      // branch name and hotel name
      branches: {
        select: { name: true, hotels: { select: { name: true } } },
      },
      online_details: { select: { delivery_address: true } },
      order_items: {
        select: {
          id: true,
          quantity: true,
          line_total: true,
          menu_items: { select: { name: true, image_url: true } },
        },
      },
    },
  });

  const [total, paid] = await Promise.all([
    prisma.orders.count({ where: { buyer_id: auth.id } }),
    prisma.orders.aggregate({
      where: { buyer_id: auth.id, payment_status: "paid" },
      _sum: { total_amount: true },
    }),
  ]);

  return NextResponse.json({
    total,
    spent: Number(paid._sum.total_amount ?? 0),
    orders: rows.map((o) => ({
      ...o,
      total_amount: Number(o.total_amount),
      order_items: o.order_items.map((i) => ({
        ...i,
        line_total: Number(i.line_total),
      })),
    })),
  });
}
