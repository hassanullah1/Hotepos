// GET /api/buyerapp/orders/:token — payment status for the app
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthBuyer } from "@/lib/buyer-auth";

export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  // The app sends "Authorization: Bearer <token>"
  const auth = await getAuthBuyer(request);
  const buyer = auth && { buyerId: auth.id };
  if (!buyer) return NextResponse.json({ error: "LOGIN_REQUIRED" }, { status: 401 });

  const { token } = await params;
  const order = await prisma.orders.findFirst({
    where: { public_token: token, buyer_id: buyer.buyerId },
    select: { payment_status: true, total_amount: true },
  });
  if (!order) return NextResponse.json({ error: "ORDER_NOT_FOUND" }, { status: 404 });

  return NextResponse.json(
    { status: order.payment_status, amount: Number(order.total_amount) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
