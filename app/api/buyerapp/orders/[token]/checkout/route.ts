// GET /api/buyerapp/orders/:token/checkout — the app opens this in the browser
import { prisma } from "@/lib/prisma";
import { hesab } from "../../../_lib/hesabpay";
import { page } from "../../../_lib/html";

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const order = await prisma.orders.findUnique({
    where: { public_token: token },
    select: { id: true, order_number: true, total_amount: true, status: true, payment_status: true },
  });
  if (!order) return page("Order not found", "", 404);
  if (order.payment_status === "paid") return page("Already paid. Return to the app.");
  if (order.status !== "open") return page("This order can no longer be paid.");

  const back = `${process.env.SITE_URL}/api/buyerapp/orders/${token}/result`;
  try {
    // items[0].id = order.id is what your webhook uses to find the order
    const session = await hesab("/api/v1/payment/create-session", {
      user_id: order.id,
      items: [
        {
          id: order.id,
          name: `Order ${order.order_number}`,
          price: Number(order.total_amount),
        },
      ],
      redirect_success_url: `${back}?back=success`,
      redirect_failure_url: `${back}?back=failed`,
    });
    await prisma.orders.updateMany({
      where: { id: order.id, payment_status: { not: "paid" } },
      data: { payment_reference: session.session_id, payment_status: "unpaid" },
    });
    const url = JSON.stringify(session.url).replace(/</g, "\\u003c");
    return page(
      "Opening HesabPay…",
      `<script>location.replace(${url})</script>`,
    );
  } catch (err) {
    console.error("Checkout failed:", err);
    return page(
      "Payment is not working now. Return to the app and try again.",
      "",
      502,
    );
  }
}
