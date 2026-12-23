// GET /api/buyerapp/orders/:token/receipt — the app opens this in the browser
import { prisma } from "@/lib/prisma";
import { page } from "../../../_lib/html";

// The logo is embedded in the page, so the canvas can still be saved as PNG
async function logoData(url: string | null, base: string) {
  if (!url) return "";
  if (url.startsWith("data:image/")) return url;
  try {
    const full = new URL(url, base);
    if (full.protocol !== "https:" && full.origin !== new URL(base).origin)
      return "";
    const res = await fetch(full, { signal: AbortSignal.timeout(5000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.startsWith("image/")) return "";
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > 2_000_000) return "";
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return "";
  }
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const order = await prisma.orders.findUnique({
    where: { public_token: token },
    select: {
      order_number: true,
      order_type: true,
      subtotal: true,
      discount_amount: true,
      tax_amount: true,
      service_charge: true,
      total_amount: true,
      payment_status: true,
      created_at: true,
      branches: {
        select: {
          name: true,
          address: true,
          city: true,
          phone: true,
          hotels: { select: { name: true, logo_url: true } },
        },
      },
      order_items: {
        orderBy: { created_at: "asc" },
        select: {
          quantity: true,
          unit_price: true,
          line_total: true,
          menu_items: { select: { name: true } },
        },
      },
    },
  });
  if (!order) return page("Order not found", "", 404);
  if (order.payment_status !== "paid")
    return page("This order is not paid yet.", "", 404);

  const branch = order.branches;
  const subtotal = Number(order.subtotal);
  const discount = Number(order.discount_amount);
  const tax = Number(order.tax_amount);
  const service = Number(order.service_charge);
  const total = Number(order.total_amount);
  // Whatever is left of the total is the delivery fee
  const fee =
    Math.round((total - subtotal - tax - service + discount) * 100) / 100;

  const data = JSON.stringify({
    hotel: branch.hotels.name,
    branch: branch.name,
    address: [branch.address, branch.city].filter(Boolean).join(", "),
    phone: branch.phone ?? "",
    logo: await logoData(branch.hotels.logo_url, req.url),
    number: order.order_number,
    date: order.created_at
      ? order.created_at.toLocaleString("en-GB", { timeZone: "Asia/Kabul" })
      : "",
    items: order.order_items.map((i) => ({
      name: i.menu_items.name,
      qty: i.quantity,
      price: Number(i.unit_price),
      total: Number(i.line_total),
    })),
    totals: [
      ["Subtotal", subtotal],
      ["Discount", -discount],
      ["Tax", tax],
      ["Service charge", service],
      [order.order_type === "delivery" ? "Delivery fee" : "Other fees", fee],
    ].filter((r, i) => i === 0 || r[1] !== 0),
    total,
  }).replace(/</g, "\\u003c");

  return new Response(receiptHtml(data), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function receiptHtml(data: string) {
  return `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Invoice</title>
<style>
  body{margin:0;padding:16px;background:#e7e7e4;font-family:Arial,sans-serif;text-align:center}
  canvas{width:100%;max-width:460px;box-shadow:0 6px 24px #0003}
  a{display:block;max-width:428px;margin:16px auto;padding:16px;border-radius:10px;background:#111;color:#fff;font-weight:bold;text-decoration:none}
</style>
<canvas id="c" width="800" height="1100"></canvas>
<a id="save">⬇ Download invoice</a>
<script>
const d = ${data};
const c = document.getElementById('c');
const g = c.getContext('2d');
const INK = '#161616', GREY = '#6b6b6b', RULE = '#d6d6d2', GREEN = '#127a46';
const num = n => n.toLocaleString('en-US');

function font(size, bold) { g.font = (bold ? 'bold ' : '') + size + 'px Arial, sans-serif'; }
function text(t, x, y, size, bold, color, align) {
  font(size, bold);
  g.fillStyle = color || INK;
  g.textAlign = align || 'left';
  g.fillText(t, x, y);
}
// Writes long text on several lines and returns the next y
function wrap(t, x, y, max, size, bold, color) {
  font(size, bold);
  let line = '';
  for (const word of String(t).split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (line && g.measureText(next).width > max) {
      text(line, x, y, size, bold, color);
      y += size * 1.4;
      line = word;
    } else line = next;
  }
  text(line, x, y, size, bold, color);
  return y + size * 1.4;
}
function rule(y, color, height, x) {
  g.fillStyle = color || RULE;
  g.fillRect(x || 50, y, 750 - (x || 50), height || 1);
}
function image(img, x, y, size) {
  const k = size / Math.max(img.width, img.height);
  g.drawImage(img, x, y, img.width * k, img.height * k);
}

function draw(logo, brand) {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 800, c.height);
  if (brand) {
    g.globalAlpha = 0.06;
    image(brand, 160, c.height / 2 - 200, 480);
    g.globalAlpha = 1;
  }

  // Seller on the left, invoice details on the right
  if (logo) image(logo, 50, 50, 110);
  text('INVOICE', 750, 90, 42, true, INK, 'right');
  text('No. ' + d.number, 750, 128, 20, false, GREY, 'right');
  text(d.date, 750, 156, 20, false, GREY, 'right');

  let y = wrap(d.hotel, 50, 210, 700, 32, true);
  y = wrap(d.branch, 50, y, 700, 22, true);
  if (d.address) y = wrap(d.address, 50, y, 700, 20, false, GREY);
  if (d.phone) y = wrap('Tel: ' + d.phone, 50, y, 700, 20, false, GREY);

  // Item table
  y += 14;
  rule(y, INK, 2);
  y += 30;
  text('Item', 50, y, 19, true);
  text('Qty', 470, y, 19, true, INK, 'right');
  text('Price', 600, y, 19, true, INK, 'right');
  text('Amount', 750, y, 19, true, INK, 'right');
  y += 16;
  rule(y, INK, 2);
  y += 38;
  for (const item of d.items) {
    text(num(item.qty), 470, y, 21, false, INK, 'right');
    text(num(item.price), 600, y, 21, false, INK, 'right');
    text(num(item.total), 750, y, 21, false, INK, 'right');
    y = wrap(item.name, 50, y, 350, 21);
    rule(y - 14);
    y += 24;
  }

  // Totals under the Price and Amount columns
  const totalsTop = y;
  for (const [label, value] of d.totals) {
    text(label, 600, y, 20, false, GREY, 'right');
    text(num(value), 750, y, 20, false, INK, 'right');
    y += 34;
  }
  rule(y - 14, INK, 2, 430);
  y += 26;
  text('Total (AFN)', 600, y, 24, true, INK, 'right');
  text(num(d.total), 750, y, 30, true, INK, 'right');

  // Stamp
  g.save();
  g.translate(150, totalsTop + 40);
  g.rotate(-0.16);
  g.strokeStyle = GREEN;
  g.lineWidth = 4;
  g.strokeRect(-80, -34, 160, 68);
  text('PAID', 0, 14, 40, true, GREEN, 'center');
  g.restore();
  text('Paid with HesabPay', 50, y, 19, false, GREY);

  y += 70;
  rule(y);
  text('Thank you for your order.', 400, y + 42, 21, true, INK, 'center');
  text('Melmah', 400, y + 72, 18, false, GREY, 'center');
  return y + 110;
}

// Resolves to null if a picture cannot load, so the invoice still appears
function load(src) {
  return new Promise(done => {
    if (!src) return done(null);
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = src;
  });
}

// Melmah.png is in the public folder, so it is served from the site root
Promise.all([load(d.logo), load('/Melmah.png')]).then(([hotel, brand]) => {
  const logo = hotel || brand; // hotels without a logo get yours
  c.height = draw(logo, brand); // first pass measures the height
  draw(logo, brand);
  const a = document.getElementById('save');
  a.href = c.toDataURL('image/png');
  a.download = 'invoice-' + d.number + '.png';
});
</script>`;
}
