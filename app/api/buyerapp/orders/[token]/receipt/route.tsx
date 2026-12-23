// GET /api/buyerapp/orders/:token/receipt — the app opens this in the browser
import { prisma } from "@/lib/prisma";
import { page } from "../../../_lib/html";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const order = await prisma.orders.findUnique({
    where: { public_token: token },
    select: {
      order_number: true,
      total_amount: true,
      payment_status: true,
      created_at: true,
    },
  });
  if (!order) return page("Order not found", "", 404);
  if (order.payment_status !== "paid")
    return page("This order is not paid yet.", "", 404);

  const html = receiptPage({
    order_number: order.order_number,
    amount: Number(order.total_amount),
    date: order.created_at
      ? new Date(order.created_at).toLocaleString("en-GB", {
          timeZone: "Asia/Kabul",
        })
      : "",
  });
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function receiptPage({
  order_number,
  amount,
  date,
}: {
  order_number: unknown;
  amount: number;
  date: string;
}) {
  const data = JSON.stringify({ order_number, amount, date }).replace(
    /</g,
    "\\u003c",
  );
  return `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Receipt</title>
<style>
  body{margin:0;padding:20px;background:#f3f3f3;font-family:sans-serif;text-align:center}
  canvas{width:100%;max-width:360px;border-radius:16px}
  a{display:block;max-width:360px;margin:16px auto;padding:16px;border-radius:30px;background:#149954;color:#fff;font-weight:bold;text-decoration:none}
</style>
<canvas id="c" width="720" height="860"></canvas>
<a id="save">⬇ Download PNG</a>
<script>
  const d = ${data};
  const c = document.getElementById('c');
  const g = c.getContext('2d');
  const text = (t, x, y, size, color, align = 'center') => {
    g.font = 'bold ' + size + 'px sans-serif';
    g.fillStyle = color;
    g.textAlign = align;
    g.fillText(t, x, y);
  };
  g.fillStyle = '#fff'; g.fillRect(0, 0, 720, 860);
  g.fillStyle = '#149954'; g.fillRect(0, 0, 720, 360);
  text('Payment receipt', 360, 90, 34, '#fff');
  text(d.amount + ' AFN', 360, 200, 80, '#fff');
  text('✓ Paid', 360, 290, 40, '#FFE08A');
  [['Order number', d.order_number], ['Paid with', 'HesabPay'], ['Date', d.date]]
    .forEach(([label, value], i) => {
      const y = 470 + i * 110;
      text(label, 50, y, 28, '#666', 'left');
      text(String(value), 670, y, 30, '#111', 'right');
    });
  const a = document.getElementById('save');
  a.href = c.toDataURL('image/png');
  a.download = 'receipt-' + d.order_number + '.png';
</script>`;
}
